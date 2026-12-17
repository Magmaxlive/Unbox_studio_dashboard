import type { BlogStatus, BlogTransition } from '../../types/Blogs'
import type { AuthUser } from '../../api/auth'

// Mirrors apps/moderation/rules.py for ALL editorial content (blogs, videos).
// Messages are identical to the backend's, so a greyed button's tooltip
// matches the 403 the API would return. The backend is the real enforcement;
// this only decides what the UI offers. Update rules.py and this file together.
//
// BlogStatus / BlogTransition are the shared editorial status and action types.

export type Viewer = Pick<AuthUser, 'id' | 'role'> | null;

export interface EditorialItem {
    status : BlogStatus;
    contributor : string;
}

const isAdmin = (user:Viewer) => user?.role === 'admin';
const isAuthor = (item:EditorialItem, user:Viewer) => Boolean(user) && item.contributor === user?.id;
const isOneOf = (status:BlogStatus, statuses:BlogStatus[]) => statuses.includes(status);

export const REJECTED_IS_FINAL = "Rejected content is final and can't be changed. You can still delete it.";

// Mirrors get_edit_denial()
export function getEditBlockedReason(item:EditorialItem, user:Viewer) : string | null {
    const { status } = item;

    if (isAuthor(item, user)) {
        // authors may edit while in review: it stays pending, marked as edited
        if (isAdmin(user) || isOneOf(status, ['draft', 'pending', 'changes_requested'])) return null;

        if (status === 'rejected') return REJECTED_IS_FINAL;

        return 'Published or archived content can only be changed by an admin. Contact an admin if changes are needed.';
    }

    if (!isAdmin(user)) return 'You do not have permission to edit this content.';

    if (isOneOf(status, ['pending', 'published', 'archived'])) return null;

    if (status === 'changes_requested') return 'This content is back with its author for changes.';

    if (status === 'rejected') return "Rejected content is final and can't be changed.";

    return 'Drafts can only be edited by their author.';
}

// Mirrors apps/revisions/services.get_propose_denial(): the author (not an admin)
// proposes changes to their published or archived item. An admin approves them.
export function canProposeChanges(item:EditorialItem, user:Viewer) : boolean {
    return isAuthor(item, user) && !isAdmin(user) && isOneOf(item.status, ['published', 'archived']);
}

// Why the edit page can't be opened: like getEditBlockedReason, except that the
// author of published or archived content opens it to propose changes.
export function getEditPageBlockedReason(item:EditorialItem, user:Viewer) : string | null {
    return canProposeChanges(item, user) ? null : getEditBlockedReason(item, user);
}

// Mirrors get_delete_denial()
export function getDeleteBlockedReason(item:EditorialItem, user:Viewer) : string | null {
    const { status } = item;

    if (isAuthor(item, user)) {
        const allowed : BlogStatus[] = isAdmin(user)
            ? ['draft', 'changes_requested', 'rejected', 'archived']
            : ['draft', 'changes_requested', 'rejected'];

        if (isOneOf(status, allowed)) return null;

        if (status === 'pending') {
            return 'This content is pending review. Withdraw it from review before deleting.';
        }

        if (status === 'published' && isAdmin(user)) {
            return 'Published content must be archived before it can be deleted.';
        }

        return 'Published or archived content can only be removed by an admin. Contact an admin if needed.';
    }

    if (!isAdmin(user)) return 'You do not have permission to delete this content.';

    if (isOneOf(status, ['changes_requested', 'rejected', 'archived'])) return null;

    if (status === 'published') return 'Published content must be archived before it can be deleted.';

    if (status === 'pending') {
        return 'Pending content cannot be deleted. Reject it instead if it should not be published.';
    }

    return 'Drafts can only be deleted by their author.';
}

// Mirrors get_transition_denial() (role + status rules only)
function getTransitionRuleDenial(item:EditorialItem, user:Viewer, transition:BlogTransition) : string | null {
    const { status } = item;
    const author = isAuthor(item, user);
    const admin = isAdmin(user);

    switch (transition) {
        case 'submit':
            if (!author) return 'Only the author can submit this content for review.';
            if (status === 'rejected') return "Rejected content is final and can't be resubmitted.";
            if (!isOneOf(status, ['draft', 'changes_requested'])) {
                return 'Only drafts, or content sent back for changes, can be submitted for review.';
            }
            return null;

        case 'withdraw':
            if (!author) return 'Only the author can withdraw this content from review.';
            if (status !== 'pending') return 'Only content pending review can be withdrawn.';
            return null;

        case 'publish': {
            if (!admin) return 'Only admins can publish content.';
            const allowed : BlogStatus[] = author ? ['draft', 'pending'] : ['pending'];
            if (isOneOf(status, allowed)) return null;
            if (status === 'changes_requested') {
                return 'Content sent back for changes must be resubmitted by its author before it can be published.';
            }
            if (status === 'rejected') return "Rejected content is final and can't be published.";
            if (status === 'archived') return 'Archived content must be restored, not published.';
            if (status === 'published') return 'This content is already published.';
            return 'Drafts must be submitted by their author before they can be published.';
        }

        case 'request_changes':
            if (!admin) return 'Only admins can request changes.';
            if (status !== 'pending') return 'Only content pending review can be sent back for changes.';
            return null;

        case 'reject':
            if (!admin) return 'Only admins can reject content.';
            if (status !== 'pending') return 'Only content pending review can be rejected.';
            return null;

        case 'archive':
            if (!admin) return 'Only admins can archive content.';
            if (status !== 'published') return 'Only published content can be archived.';
            return null;

        case 'restore':
            if (!admin) return 'Only admins can restore content.';
            if (status !== 'archived') return 'Only archived content can be restored.';
            return null;
    }
}

export interface AvailableTransition {
    transition : BlogTransition;
    // set when the action applies but the item isn't complete yet
    disabledReason : string | null;
}

const TRANSITION_ORDER : BlogTransition[] = ['submit', 'withdraw', 'publish', 'request_changes', 'reject', 'archive', 'restore'];

// Status actions this user can take right now. Actions that don't apply are
// omitted; submit/publish are included but disabled while the item is incomplete.
// Each content type passes its own completeness check (mirrors get_submission_errors()),
// told which action it's for so an admin reads "... before publishing."
export type SubmissionAction = 'submitting' | 'publishing';

export function getAvailableTransitions<T extends EditorialItem>(
    item:T,
    user:Viewer,
    getSubmissionBlockedReason:(item:T, action:SubmissionAction) => string | null,
) : AvailableTransition[] {
    return TRANSITION_ORDER
        .filter((transition)=>getTransitionRuleDenial(item, user, transition) === null)
        .map((transition)=>({
            transition,
            disabledReason : transition === 'submit' || transition === 'publish'
                ? getSubmissionBlockedReason(item, transition === 'publish' ? 'publishing' : 'submitting')
                : null,
        }));
}

// One short explanation for the View modal, or null when edit and delete are both allowed.
export function getActionNote(item:EditorialItem, user:Viewer) : string | null {
    const editReason = getEditPageBlockedReason(item, user);
    const deleteReason = getDeleteBlockedReason(item, user);

    if (!editReason && !deleteReason) return null;

    if (editReason && deleteReason) return editReason;

    return editReason ?? deleteReason;
}