import type { ReactNode } from 'react'
import { AlertTriangle, ExternalLink, ImageOff, Loader2 } from 'lucide-react'
import type { RevisionDiffEntry } from '../../types/Revisions'
import type { Blog } from '../../types/Blogs'
import BlogCategoryBadge from '../blog/BlogCategoryBadge'
import RichTextContent from '../ui/RichTextContent'

type ImageDetail = Blog['cover_image_detail'];

interface VideoFile {
    status : string;
    failure_reason : string;
    mp4_url : string | null;
    poster_url : string | null;
}

const Empty = ({ children }:{ children : ReactNode }) => (
    <span className="text-sm italic text-gray-400">{children}</span>
)

const Text = ({ value }:{ value : string }) =>
    value.trim()
        ? <p className="whitespace-pre-wrap break-words text-sm text-gray-800">{value}</p>
        : <Empty>Empty</Empty>;

const Image = ({ image }:{ image : ImageDetail }) =>
    image?.url || image?.thumbnail_url ? (
        <img
            src={image.url ?? image.thumbnail_url ?? ''}
            alt={image.alt_text}
            className="aspect-video w-full rounded-lg bg-gray-100 object-cover"
        />
    ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg bg-gray-50 text-gray-400">
            <ImageOff size={20} />
            <span className="text-xs">No image</span>
        </div>
    );

const Embed = ({ value }:{ value : { url : string; player_url : string } }) => (
    <div className="space-y-2">
        {value.player_url ? (
            <iframe
                src={value.player_url}
                title="Video preview"
                className="aspect-video w-full rounded-lg bg-black"
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
            />
        ) : <Empty>No link</Empty>}
        {value.url && (
            <a
                href={value.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 break-all text-xs text-blue-700 hover:underline"
            >
                <ExternalLink size={12} className="shrink-0" /> {value.url}
            </a>
        )}
    </div>
);

const File = ({ file }:{ file : VideoFile | null }) => {
    if (!file) return <Empty>No file</Empty>;

    if (file.status === 'ready' && file.mp4_url) {
        return (
            <video
                src={file.mp4_url}
                poster={file.poster_url ?? undefined}
                controls
                preload="metadata"
                className="aspect-video w-full rounded-lg bg-black"
            />
        );
    }
    if (file.status === 'failed') {
        return (
            <p className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                The new file failed. {file.failure_reason}
            </p>
        );
    }
    return (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" />
            Still processing. You can approve once it's ready.
        </p>
    );
}

const renderValue = (entry:RevisionDiffEntry, side:'old' | 'new') : ReactNode => {
    switch (entry.field) {
        case 'content':
            return (
                <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-100 p-3">
                    <RichTextContent html={entry[side]} className="text-sm" />
                </div>
            );
        case 'title':
        case 'excerpt':
        case 'description':
            return <Text value={entry[side]} />;
        case 'category':
            return <BlogCategoryBadge category={entry[side]} />;
        case 'cover_image':
        case 'thumbnail':
            return <Image image={entry[side]} />;
        case 'source_url':
            return <Embed value={entry[side]} />;
        case 'media_asset':
            return <File file={entry[side]} />;
    }
}

const columnTitle = "mb-1.5 text-xs font-semibold uppercase tracking-wide"

// Each changed field: the live value beside the proposed one.
const RevisionDiff = ({ diff }:{ diff : RevisionDiffEntry[] }) => {
    if (!diff.length) {
        return (
            <p className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
                Nothing differs from the live version.
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {diff.map((entry)=>(
                <section key={entry.field} className="rounded-xl border border-gray-200 bg-white p-4">
                    <h3 className="mb-3 text-sm font-semibold capitalize text-gray-900">{entry.label}</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="min-w-0">
                            <p className={`${columnTitle} text-gray-500`}>Live now</p>
                            {renderValue(entry, 'old')}
                        </div>
                        <div className="min-w-0 rounded-lg sm:border-l sm:border-gray-100 sm:pl-4">
                            <p className={`${columnTitle} text-blue-700`}>Proposed</p>
                            {renderValue(entry, 'new')}
                        </div>
                    </div>
                </section>
            ))}
        </div>
    );
}

export default RevisionDiff
