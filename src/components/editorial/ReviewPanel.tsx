import { useState, type ReactNode } from 'react'
import { ChevronDown, Info } from 'lucide-react'
import ActionButton from '../ui/ActionButton'
import BlogStatusBadge from '../blog/BlogStatusBadge'
import HistoryTimeline from './HistoryTimeline'
import EditedAfterSubmissionBadge from './EditedAfterSubmissionBadge'
import type { BlogStatus, BlogTransition } from '../../types/Blogs'
import type { AvailableTransition } from './editorialPermissions'
import type { TransitionConfigMap } from './transitionConfig'
import type { CommentTarget } from '../../types/Comments'

export interface DetailItem {
    label : string;
    value : ReactNode;
}

interface ReviewPanelProps {
    status : BlogStatus;
    // shown instead of the status badge (e.g. a revision's "Changes: in review")
    statusBadge? : ReactNode;
    // shown after the status badge (e.g. "Changes in review" on the live item)
    extraBadges? : ReactNode;
    // what the reason box is titled (default: by status)
    rejectionTitle? : string;
    // the author changed it while in review
    editedAfterSubmissionAt? : string | null;
    rejectionReason : string;
    actionNote : string | null;
    transitions : AvailableTransition[];
    config : TransitionConfigMap;
    isBusy : boolean;
    onTransition : (transition:BlogTransition) => void;
    editBlockedReason : string | null;
    // no Edit button without it (a revision is edited by its author only)
    onEdit? : () => void;
    details : DetailItem[];
    // the conversation with the author (a CommentsPanel)
    comments? : ReactNode;
    // whose approval history to show: the item, or the proposed changes
    historyTarget : CommentTarget;
    currentUserId : string | undefined;
}

const panelClass = "rounded-xl border border-gray-200 bg-white p-4"
const panelTitleClass = "text-xs font-semibold uppercase tracking-wide text-gray-500"
const actionButtonClass = "w-full rounded-lg px-4 py-2.5 text-sm font-medium transition"

const DetailRow = ({ label, value }:DetailItem) => (
    <div className="flex items-start justify-between gap-3 py-1.5">
        <dt className="shrink-0 text-xs text-gray-500">{label}</dt>
        <dd className="min-w-0 text-right text-sm font-medium text-gray-800">{value}</dd>
    </div>
)

// The right-hand review column shared by the blog and video previews:
// status + actions, details, and the activity history.
const ReviewPanel = ({
    status, statusBadge, extraBadges, rejectionTitle, editedAfterSubmissionAt, rejectionReason,
    actionNote, transitions, config, isBusy, onTransition,
    editBlockedReason, onEdit, details, comments, historyTarget, currentUserId,
}:ReviewPanelProps) => {
    const [isActivityOpen, setIsActivityOpen] = useState(false);
    // sent back (the author fixes it) or rejected (final): both show the reason
    const sentBack = status === 'changes_requested';
    const showRejectionReason = (sentBack || status === 'rejected') && Boolean(rejectionReason);

  return (
    <aside className="order-first flex flex-col gap-4 tablet:order-none tablet:sticky tablet:top-0 tablet:self-start">
        {/* status + actions */}
        <section className={panelClass}>
            <h2 className={panelTitleClass}>Status</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
                {statusBadge ?? <BlogStatusBadge status={status} />}
                {status === 'pending' && <EditedAfterSubmissionBadge editedAt={editedAfterSubmissionAt} />}
                {extraBadges}
            </div>

            {showRejectionReason && (
                <div className={`mt-3 rounded-lg border p-3 ${sentBack ? 'border-orange-100 bg-orange-50 text-orange-800' : 'border-red-100 bg-red-50 text-red-700'}`}>
                    <p className="text-xs font-semibold">{rejectionTitle ?? (sentBack ? 'Changes requested' : 'Rejection reason')}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{rejectionReason}</p>
                </div>
            )}

            {actionNote && (
                <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-gray-500">
                    <Info size={14} className="mt-0.5 shrink-0 text-gray-400" />
                    {actionNote}
                </p>
            )}

            <div className="mt-4 flex flex-col gap-2">
                {transitions.map(({transition, disabledReason})=>{
                    const item = config[transition];
                    return (
                        <ActionButton
                            key={transition}
                            onClick={()=>onTransition(transition)}
                            disabledReason={isBusy ? 'Please wait...' : disabledReason}
                            className={actionButtonClass}
                            enabledClassName={item.className}
                            disabledClassName="cursor-not-allowed bg-gray-100 text-gray-400"
                        >
                            {item.label}
                        </ActionButton>
                    )
                })}

                {onEdit && (
                    <ActionButton
                        onClick={onEdit}
                        disabledReason={editBlockedReason}
                        className={actionButtonClass}
                        enabledClassName="bg-blue-600 text-white hover:bg-blue-700"
                        disabledClassName="cursor-not-allowed border border-gray-100 text-gray-300"
                    >
                        Edit
                    </ActionButton>
                )}
            </div>
        </section>

        {/* details */}
        <section className={panelClass}>
            <h2 className={panelTitleClass}>Details</h2>
            <dl className="mt-2 divide-y divide-gray-50">
                {details.map((detail)=>(
                    <DetailRow key={detail.label} {...detail} />
                ))}
            </dl>
        </section>

        {comments && (
            <section className={panelClass}>
                <h2 className={panelTitleClass}>Comments</h2>
                <div className="mt-2">{comments}</div>
            </section>
        )}

        {/* history (fetched only when opened) */}
        <section className={panelClass}>
            <button
                type="button"
                onClick={()=>setIsActivityOpen((open)=>!open)}
                aria-expanded={isActivityOpen}
                className="flex w-full cursor-pointer items-center justify-between text-left"
            >
                <h2 className={panelTitleClass}>History</h2>
                <ChevronDown size={16} className={`text-gray-400 transition ${isActivityOpen ? 'rotate-180' : ''}`} />
            </button>

            {isActivityOpen && (
                <div className="mt-3 max-h-80 overflow-y-auto pr-1">
                    <HistoryTimeline target={historyTarget} currentUserId={currentUserId} />
                </div>
            )}
        </section>
    </aside>
  )
}

export default ReviewPanel