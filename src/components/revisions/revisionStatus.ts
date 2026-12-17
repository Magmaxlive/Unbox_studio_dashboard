import type { RevisionStatus } from '../../types/Revisions'

// "Changes: draft / in review / needs changes"
export const REVISION_STATUS_CONFIG : Record<RevisionStatus, { label : string; className : string }> = {
    draft : { label : 'draft', className : 'bg-gray-100 text-gray-700' },
    pending : { label : 'in review', className : 'bg-amber-100 text-amber-800' },
    changes_requested : { label : 'needs changes', className : 'bg-orange-100 text-orange-800' },
    rejected : { label : 'not accepted', className : 'bg-red-100 text-red-700' },
    approved : { label : 'approved', className : 'bg-green-100 text-green-800' },
    withdrawn : { label : 'discarded', className : 'bg-gray-100 text-gray-500' },
};

export const isOpenRevision = (status:RevisionStatus | undefined | null) =>
    status === 'draft' || status === 'pending' || status === 'changes_requested';

// the short badge on list rows: only what others need to know about
export const revisionListLabel = (status:RevisionStatus) : string | null =>
    status === 'pending' ? 'Changes in review'
    : status === 'changes_requested' ? 'Changes need work'
    : status === 'draft' ? 'Draft changes'
    : null;

// Mirrors apps/revisions/services.approve(): a new video file must be ready.
// Same messages as the API.
export function getApproveBlockedReason(revision:{ status : RevisionStatus; media : { status : string } | null }) : string | null {
    if (revision.status !== 'pending') return 'Only changes in review can be approved.';
    const file = revision.media?.status;
    if (file === 'uploading' || file === 'processing' || file === 'pending') {
        return 'The new video file is still processing. Approve once it is ready.';
    }
    if (file === 'failed') return 'The new video file failed. The author needs to upload it again.';
    return null;
}
