import { useState } from 'react'
import { ChevronDown, ChevronUp, Film, GripVertical, Search } from 'lucide-react'
import { toast } from 'sonner'
import {
    useFeatured, useFeatureVideo, useReorderFeatured, useSetFeaturedUntil, useUnfeatureVideo,
} from '../../../hooks/queries/featured'
import { useVideos } from '../../../hooks/queries/videos'
import type { FeaturedVideo } from '../../../types/Featured'
import formatDate, { formatDateTime } from '../../../utlis/formatDate'
import { handleMutationError } from '../../../utlis/handleMutationError'
import { moveId } from '../../settings/reviewReasons'
import { featuredPlacement, fromLocalInput, moveTo, toLocalInput, type FeaturedPlacement } from '../featured'

const panelClass = "rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
const smallButton = "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"
const arrowButton = "flex size-7 cursor-pointer items-center justify-center rounded-md bg-gray-500 text-white transition hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-30"

const PLACEMENT : Record<FeaturedPlacement, { label : string; className : string }> = {
    on_home : { label : 'On the home page', className : 'bg-green-50 text-green-700' },
    waiting : { label : 'Waiting for a slot', className : 'bg-gray-100 text-gray-600' },
    expired : { label : 'Ended', className : 'bg-red-50 text-red-700' },
};

const Thumb = ({ video, className }:{ video : Pick<FeaturedVideo, 'thumbnail' | 'title'>; className : string }) => (
    video.thumbnail?.thumbnail_url || video.thumbnail?.url ? (
        <img
            src={video.thumbnail.thumbnail_url ?? video.thumbnail.url ?? ''}
            alt=""
            className={`${className} rounded-md bg-gray-100 object-cover`}
        />
    ) : (
        <div className={`${className} flex items-center justify-center rounded-md bg-gray-100 text-gray-400`}>
            <Film size={16} />
        </div>
    )
)

// the optional end date of one featured video
const EndDate = ({ video }:{ video : FeaturedVideo }) => {
    const setUntil = useSetFeaturedUntil();
    const [value, setValue] = useState(toLocalInput(video.featured_until));
    const changed = value !== toLocalInput(video.featured_until);

    const save = (next:string) => {
        setUntil.mutate({ id : video.id, featuredUntil : fromLocalInput(next) }, {
            onSuccess : ()=>toast.success(next ? 'End date saved' : 'End date removed'),
            onError : (error)=>{
                handleMutationError(error);
                setValue(toLocalInput(video.featured_until));
            },
        });
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={`until-${video.id}`} className="text-xs text-gray-500">Until</label>
            <input
                id={`until-${video.id}`}
                type="datetime-local"
                value={value}
                onChange={(e)=>setValue(e.target.value)}
                className="rounded-lg border border-gray-200 px-2 py-1 text-xs outline-none focus:border-gray-900"
            />
            {changed && (
                <button type="button" onClick={()=>save(value)} disabled={setUntil.isPending}
                    className={`${smallButton} bg-blue-600 hover:bg-blue-700`}>
                    Save
                </button>
            )}
            {!changed && video.featured_until && (
                <button type="button" onClick={()=>{ setValue(''); save(''); }} disabled={setUntil.isPending}
                    className={`${smallButton} bg-gray-500 hover:bg-gray-600`}>
                    No end date
                </button>
            )}
        </div>
    )
}

// Admins: choose the videos the public home page shows first, and their order.
const FeaturedPage = () => {
    const { data, isLoading, isError, refetch } = useFeatured();
    const featureMutation = useFeatureVideo();
    const unfeatureMutation = useUnfeatureVideo();
    const reorderMutation = useReorderFeatured();

    const [search, setSearch] = useState('');
    const published = useVideos({ status : 'published', search : search.trim() || undefined, page_size : 8 });

    const [draggedId, setDraggedId] = useState<string | null>(null);

    if (isLoading) return <p className="text-sm text-gray-500">Loading featured videos...</p>;

    if (isError || !data) {
        return (
            <div className="flex items-center gap-3">
                <p className="text-sm text-red-600">Couldn't load the featured videos.</p>
                <button type="button" onClick={()=>refetch()} className={`${smallButton} bg-gray-900 hover:bg-gray-700`}>Retry</button>
            </div>
        )
    }

    const featured = data.featured;
    const ids = featured.map((video)=>video.id);
    const homeIds = new Set(data.home.map((video)=>video.id));
    const featuredIds = new Set(ids);
    const busy = reorderMutation.isPending || unfeatureMutation.isPending;

    const reorder = (next:string[]) => {
        if (next === ids) return;
        reorderMutation.mutate(next, { onError : (error)=>handleMutationError(error) });
    }

    const add = (id:string) => {
        featureMutation.mutate({ id }, {
            onSuccess : ()=>toast.success('Video featured'),
            onError : (error)=>handleMutationError(error),
        });
    }

    const remove = (video:FeaturedVideo) => {
        unfeatureMutation.mutate(video.id, {
            onSuccess : ()=>toast.success(`"${video.title}" is no longer featured`),
            onError : (error)=>handleMutationError(error),
        });
    }

    const candidates = (published.data?.results ?? []).filter((video)=>!featuredIds.has(video.id));

  return (
    <div className="flex max-w-5xl flex-col gap-6">
        <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Featured videos</h1>
            <p className="mt-1 text-sm text-gray-500">
                The home page shows {data.home_count} videos: featured ones first, in this order, then the latest published.
            </p>
        </div>

        {/* what visitors see right now */}
        <section className={panelClass}>
            <h2 className="text-sm font-semibold text-gray-900">On the home page now</h2>
            {data.home.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">No published videos yet.</p>
            ) : (
                <ol className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                    {data.home.map((video, index)=>(
                        <li key={video.id} className="min-w-0">
                            <Thumb video={video} className="aspect-video w-full" />
                            <p className="mt-1.5 truncate text-sm font-medium text-gray-900" title={video.title}>
                                {index + 1}. {video.title}
                            </p>
                            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                featuredIds.has(video.id) ? 'bg-violet-50 text-violet-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                                {featuredIds.has(video.id) ? 'Featured' : 'Latest'}
                            </span>
                        </li>
                    ))}
                </ol>
            )}
        </section>

        {/* the featured list */}
        <section className={panelClass}>
            <h2 className="text-sm font-semibold text-gray-900">Featured, in order</h2>
            <p className="mt-1 text-xs text-gray-500">Drag to reorder, or use the arrows. An end date is optional.</p>

            {featured.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">Nothing featured. The home page shows the latest videos.</p>
            ) : (
                <ul className="mt-3 space-y-2">
                    {featured.map((video, index)=>{
                        const placement = PLACEMENT[featuredPlacement(video, homeIds)];
                        return (
                            <li
                                key={video.id}
                                draggable={!busy}
                                onDragStart={(e)=>{ setDraggedId(video.id); e.dataTransfer.effectAllowed = 'move'; }}
                                onDragOver={(e)=>{ if (draggedId) e.preventDefault(); }}
                                onDrop={(e)=>{
                                    e.preventDefault();
                                    if (draggedId) reorder(moveTo(ids, draggedId, video.id));
                                    setDraggedId(null);
                                }}
                                onDragEnd={()=>setDraggedId(null)}
                                className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 transition ${
                                    draggedId === video.id ? 'border-violet-300 bg-violet-50 opacity-60' : 'border-gray-200 bg-white'
                                }`}
                            >
                                <GripVertical size={16} className="shrink-0 cursor-grab text-gray-400" aria-hidden />
                                <div className="flex flex-col gap-1">
                                    <button type="button" onClick={()=>reorder(moveId(ids, index, -1))}
                                        disabled={index === 0 || busy} aria-label={`Move "${video.title}" up`} className={arrowButton}>
                                        <ChevronUp size={14} />
                                    </button>
                                    <button type="button" onClick={()=>reorder(moveId(ids, index, 1))}
                                        disabled={index === featured.length - 1 || busy} aria-label={`Move "${video.title}" down`} className={arrowButton}>
                                        <ChevronDown size={14} />
                                    </button>
                                </div>
                                <Thumb video={video} className="h-12 w-20 shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-gray-900">{index + 1}. {video.title}</p>
                                    <p className="text-xs capitalize text-gray-500">{video.contributor_name}</p>
                                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${placement.className}`}>
                                        {placement.label}
                                        {video.is_expired && video.featured_until ? ` ${formatDateTime(video.featured_until)}` : ''}
                                    </span>
                                </div>
                                <EndDate key={video.featured_until ?? 'none'} video={video} />
                                <button type="button" onClick={()=>remove(video)} disabled={busy}
                                    className={`${smallButton} bg-red-600 hover:bg-red-700`}>
                                    Remove
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>

        {/* pick from published videos */}
        <section className={panelClass}>
            <h2 className="text-sm font-semibold text-gray-900">Add a video</h2>
            <p className="mt-1 text-xs text-gray-500">Only published videos can be featured. New ones go to the end of the list.</p>
            <div className="relative mt-3 max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                    type="search"
                    value={search}
                    onChange={(e)=>setSearch(e.target.value)}
                    placeholder="Search published videos"
                    aria-label="Search published videos"
                    className="w-full rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-sm outline-none focus:border-gray-900"
                />
            </div>

            {published.isLoading ? (
                <p className="mt-3 text-sm text-gray-500">Loading videos...</p>
            ) : candidates.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">
                    {search ? 'No published videos match.' : 'Every published video on this page is already featured.'}
                </p>
            ) : (
                <ul className="mt-3 divide-y divide-gray-100">
                    {candidates.map((video)=>(
                        <li key={video.id} className="flex items-center gap-3 py-2">
                            <Thumb video={{ title : video.title, thumbnail : video.thumbnail_detail }} className="h-10 w-16 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-gray-900">{video.title}</p>
                                <p className="text-xs text-gray-500">Published {formatDate(video.published_at)}</p>
                            </div>
                            <button type="button" onClick={()=>add(video.id)} disabled={featureMutation.isPending}
                                className={`${smallButton} bg-violet-600 hover:bg-violet-700`}>
                                Feature
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    </div>
  )
}

export default FeaturedPage
