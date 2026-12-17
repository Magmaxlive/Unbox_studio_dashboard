import { useState } from "react"
import { Lock } from "lucide-react"
import { useHistory } from "../../hooks/queries/history"
import type { CommentTarget } from "../../types/Comments"
import type { HistoryEntry } from "../../types/History"
import { formatDateTime } from "../../utlis/formatDate"
import { describeHistoryActor, historyDot, historyChangedFields } from "./history"

interface HistoryTimelineProps {
    target : CommentTarget;
    currentUserId : string | undefined;
}

const HistoryItem = ({entry, currentUserId}:{entry:HistoryEntry; currentUserId:string | undefined}) => {
    const changed = historyChangedFields(entry.changed_fields);
    const actor = describeHistoryActor(entry, currentUserId);
    const isComment = entry.type === 'comment';

    return (
        <li className="relative pl-6">
            <span className={`absolute left-[-5px] top-1.5 size-2.5 rounded-full ring-2 ring-white ${historyDot(entry)}`} />

            <p className="flex flex-wrap items-center gap-x-1 text-sm text-gray-800">
                <span className="font-medium">{entry.label}</span>
                {entry.internal && <Lock size={12} className="text-amber-600" aria-label="Admins only" />}
                <span className="text-gray-500">by</span>
                <span className="font-medium capitalize">{actor.name}</span>
                {actor.role && <span className="text-xs text-gray-500">({actor.role})</span>}
            </p>

            {/* the viewer's own time zone */}
            <time dateTime={entry.created_at} className="text-xs text-gray-500">
                {formatDateTime(entry.created_at)}
            </time>

            {changed && (
                <p className="mt-1 text-xs text-gray-600">
                    Changed: <span className="font-medium">{changed}</span>
                </p>
            )}

            {entry.note && (
                <p className={`mt-1.5 whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-xs ${
                    entry.internal ? 'bg-amber-50 text-amber-900'
                    : isComment ? 'bg-blue-50 text-gray-800'
                    : 'bg-gray-50 text-gray-700'
                }`}>
                    {entry.note}
                </p>
            )}
        </li>
    )
}

interface HistoryPageProps {
    target : CommentTarget;
    page : number;
    currentUserId : string | undefined;
    isLastShown : boolean;
    onShowMore : () => void;
}

// One page of entries; each page is its own cached query.
const HistoryPage = ({target, page, currentUserId, isLastShown, onShowMore}:HistoryPageProps) => {
    const {data, isLoading, isError, refetch} = useHistory(target, page);

    if (isLoading) {
        return <li className="pl-6 text-xs text-gray-500">Loading history...</li>
    }

    if (isError) {
        return (
            <li className="pl-6 text-xs text-red-600">
                Couldn't load the history.{' '}
                <button type="button" onClick={()=>refetch()} className="cursor-pointer underline">Retry</button>
            </li>
        )
    }

    if (page === 1 && !data?.results.length) {
        return <li className="pl-6 text-xs text-gray-500">Nothing recorded yet.</li>
    }

    return (
        <>
            {data?.results.map((entry)=>(
                <HistoryItem key={`${entry.type}-${entry.id}`} entry={entry} currentUserId={currentUserId} />
            ))}

            {isLastShown && data?.next && (
                <li className="pl-6">
                    <button
                        type="button"
                        onClick={onShowMore}
                        className="cursor-pointer rounded-lg bg-gray-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-gray-600"
                    >
                        Show older
                    </button>
                </li>
            )}
        </>
    )
}

// The approval history, newest first: who did what and when, with reasons and comments.
const HistoryTimeline = ({target, currentUserId}:HistoryTimelineProps) => {
    const [pagesShown, setPagesShown] = useState(1);

  return (
    <ol className="ml-1.5 space-y-4 border-l border-gray-200 py-2">
        {Array.from({length : pagesShown}, (_, index)=>{
            const page = index + 1;
            return (
                <HistoryPage
                    key={page}
                    target={target}
                    page={page}
                    currentUserId={currentUserId}
                    isLastShown={page === pagesShown}
                    onShowMore={()=>setPagesShown((count)=>count + 1)}
                />
            )
        })}
    </ol>
  )
}

export default HistoryTimeline
