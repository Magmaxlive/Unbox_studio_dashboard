import { FileText, Film } from 'lucide-react'
import Modal from '../ui/Modal'
import CommentsPanel from '../comments/CommentsPanel'
import type { AuthUser } from '../../api/auth'
import type { Revision } from '../../types/Revisions'
import ReviewPanel, { type DetailItem } from '../editorial/ReviewPanel'
import { useReviewActions } from '../editorial/useReviewActions'
import { buildTransitionConfig, type TransitionConfigMap } from '../editorial/transitionConfig'
import type { AvailableTransition } from '../editorial/editorialPermissions'
import BlogStatusBadge from '../blog/BlogStatusBadge'
import formatDate from '../../utlis/formatDate'
import { useRevision, useRevisionAction } from '../../hooks/queries/revisions'
import { RevisionStatusChip } from './RevisionBadge'
import RevisionDiff from './RevisionDiff'
import { getApproveBlockedReason } from './revisionStatus'

interface RevisionReviewModalProps {
    revision : Revision;
    user : AuthUser | null;
    onClose : () => void;
}

const CHANGES_NOUN = { singular : 'changes', plural : 'changes' };

// Approve = publish the changes onto the live item; request changes = back to
// the author with a reason; reject = closed, the live item stays as it is.
// The shared review actions only know item transitions, so 'publish' stands
// for approve here.
const buildRevisionConfig = (itemIsPublished:boolean) : TransitionConfigMap => {
    const base = buildTransitionConfig(CHANGES_NOUN);
    return {
        ...base,
        publish : {
            label : 'Approve changes',
            successMessage : itemIsPublished ? 'Changes approved. They are live now.' : 'Changes approved',
            className : 'bg-green-600 text-white hover:bg-green-700',
            confirm : {
                title : 'approve these changes?',
                description : itemIsPublished
                    ? 'They replace the live version on the public website straight away.'
                    : 'They are applied to the archived item.',
                confirmText : 'approve',
                variant : 'default',
            },
        },
        request_changes : {
            ...base.request_changes,
            successMessage : 'Changes sent back to the author',
        },
        reject : {
            ...base.reject,
            label : 'Reject changes',
            successMessage : 'Changes rejected. The live version stays as it is.',
        },
    };
}

// An admin reviews proposed changes: the live value beside the proposed one.
const RevisionReviewModal = ({ revision, user, onClose }:RevisionReviewModalProps) => {
    const { data:liveRevision } = useRevision(revision.id);
    const current = liveRevision ?? revision;
    const { item, kind } = current;

    const actionMutation = useRevisionAction(kind);
    const config = buildRevisionConfig(item.status === 'published');

    const review = useReviewActions({
        item : { id : current.id, title : item.title },
        noun : CHANGES_NOUN,
        config,
        isPending : actionMutation.isPending,
        runMutation : ({transition, reason}, callbacks)=>actionMutation.mutate(
            {
                itemId : item.id,
                action : transition === 'publish' ? 'approve' : transition === 'request_changes' ? 'request_changes' : 'reject',
                reason,
            },
            callbacks,
        ),
    });

    const handleClose = () => {
        if (review.isBusy || review.isDialogOpen) return;
        onClose();
    }

    const isAdmin = user?.role === 'admin';
    const transitions : AvailableTransition[] = isAdmin && current.status === 'pending'
        ? [
            { transition : 'publish', disabledReason : getApproveBlockedReason(current) },
            { transition : 'request_changes', disabledReason : null },
            { transition : 'reject', disabledReason : null },
        ]
        : [];

    const Icon = kind === 'blog' ? FileText : Film;

    const details : DetailItem[] = [
        { label : 'Live status', value : <BlogStatusBadge status={item.status} /> },
        { label : 'Contributor', value : <span className="capitalize">{current.author_name}</span> },
        { label : 'Submitted', value : formatDate(current.submitted_at) },
        { label : 'Last updated', value : formatDate(current.updated_at) },
    ];

  return (
    <>
        <Modal isOpen onClose={handleClose} title="Review changes" maxWidth="max-w-6xl">
            <div className="grid grid-cols-1 gap-8 py-2 tablet:grid-cols-[minmax(0,1fr)_280px]">
                <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500">
                        <Icon size={14} />
                        Changes to a {item.status === 'archived' ? 'archived' : 'published'} {kind}
                    </p>
                    <h2 className="mt-1 text-xl font-bold leading-tight text-gray-900 sm:text-2xl">{item.title}</h2>
                    <p className="mt-1 text-sm text-gray-500">
                        {current.diff.length} change{current.diff.length === 1 ? '' : 's'} proposed by{' '}
                        <span className="font-medium capitalize text-gray-700">{current.author_name}</span>.
                        Only these fields change when you approve.
                    </p>

                    <div className="mt-5">
                        <RevisionDiff diff={current.diff} />
                    </div>
                </div>

                <ReviewPanel
                    status={['pending', 'changes_requested', 'rejected'].includes(current.status)
                        ? current.status as 'pending' | 'changes_requested' | 'rejected'
                        : item.status}
                    statusBadge={<RevisionStatusChip status={current.status} />}
                    editedAfterSubmissionAt={current.edited_after_submission_at}
                    rejectionReason={current.rejection_reason}
                    actionNote={current.status === 'pending' ? null : 'These changes are no longer waiting for review.'}
                    transitions={transitions}
                    config={config}
                    isBusy={review.isBusy}
                    onTransition={review.handleTransitionClick}
                    editBlockedReason={null}
                    details={details}
                    historyTarget={{ kind : 'revision', id : current.id }}
                    currentUserId={user?.id}
                    comments={<CommentsPanel target={{ kind : 'revision', id : current.id }} isAdmin={isAdmin} />}
                />
            </div>
        </Modal>

        {/* dialogs are siblings of the Modal (its panel uses a transform) */}
        {review.dialogs}
    </>
  )
}

export default RevisionReviewModal
