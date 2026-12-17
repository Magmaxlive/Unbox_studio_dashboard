import { Info } from 'lucide-react'
import type { BlogStatus } from '../../types/Blogs'
import type { Revision } from '../../types/Revisions'
import { RevisionStatusChip } from './RevisionBadge'

interface RevisionBannerProps {
    noun : 'blog' | 'video';
    itemStatus : BlogStatus;
    revision : Revision | null;
    // the revision open when the page loaded was closed meanwhile (approved, or discarded elsewhere)
    closedMeanwhile : boolean;
}

// The author editing their published or archived item: what happens to the changes.
const RevisionBanner = ({ noun, itemStatus, revision, closedMeanwhile }:RevisionBannerProps) => {
    const state = itemStatus === 'archived' ? 'an archived' : 'a published';

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
                <Info size={16} className="mt-0.5 shrink-0" />
                <p>
                    You're editing {state} {noun}. Your changes go live after an admin approves them.
                    {revision?.status === 'pending' && ' They are in review now. Saving updates them for the reviewer.'}
                </p>
            </div>

            {closedMeanwhile && !revision && (
                <div className="flex items-start gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-800" role="status">
                    <Info size={16} className="mt-0.5 shrink-0" />
                    <p>Your changes were closed: approved, or discarded in another tab. Reload the page to see the latest version.</p>
                </div>
            )}

            {revision?.status === 'changes_requested' && revision.rejection_reason && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-red-700">What needs to change</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-red-700">{revision.rejection_reason}</p>
                </div>
            )}
        </div>
    )
}

export { RevisionStatusChip }
export default RevisionBanner
