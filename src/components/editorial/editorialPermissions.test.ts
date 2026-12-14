import { describe, expect, it, vi } from 'vitest'
import type { BlogStatus, BlogTransition } from '../../types/Blogs'
import {
    getActionNote,
    getAvailableTransitions,
    getDeleteBlockedReason,
    getEditBlockedReason,
    type EditorialItem,
    type Viewer,
} from './editorialPermissions'

// ── who is looking ──
// Each item below belongs to `author`; the viewer's relation to it is what matters.
const CONTRIBUTOR : Viewer = { id : 'c1', role : 'contributor' };
const OTHER_CONTRIBUTOR : Viewer = { id : 'c2', role : 'contributor' };
const ADMIN : Viewer = { id : 'a1', role : 'admin' };
const OTHER_ADMIN : Viewer = { id : 'a2', role : 'admin' };

const contributorItem = (status:BlogStatus) : EditorialItem => ({ status, contributor : 'c1' });
const adminItem = (status:BlogStatus) : EditorialItem => ({ status, contributor : 'a1' });

const STATUSES : BlogStatus[] = ['draft', 'pending', 'published', 'rejected', 'archived'];

// ── the exact messages (identical to apps/moderation/rules.py by design) ──
const EDIT = {
    pendingAuthor : 'This content is pending review. Withdraw it from review before editing.',
    authorLocked : 'Published or archived content can only be changed by an admin. Contact an admin if changes are needed.',
    noPermission : 'You do not have permission to edit this content.',
    rejectedWithAuthor : 'Rejected content is back with its author for changes.',
    draftAuthorOnly : 'Drafts can only be edited by their author.',
};

const DELETE = {
    pendingAuthor : 'This content is pending review. Withdraw it from review before deleting.',
    mustArchive : 'Published content must be archived before it can be deleted.',
    authorLocked : 'Published or archived content can only be removed by an admin. Contact an admin if needed.',
    noPermission : 'You do not have permission to delete this content.',
    pendingReject : 'Pending content cannot be deleted. Reject it instead if it should not be published.',
    draftAuthorOnly : 'Drafts can only be deleted by their author.',
};

type Expectations<T> = Record<BlogStatus, T>;

interface Scenario {
    name : string;
    viewer : Viewer;
    item : (status:BlogStatus) => EditorialItem;
    edit : Expectations<string | null>;
    delete : Expectations<string | null>;
    transitions : Expectations<BlogTransition[]>;
}

// role × status × action. A null message means "allowed".
const SCENARIOS : Scenario[] = [
    {
        name : 'contributor, own content',
        viewer : CONTRIBUTOR,
        item : contributorItem,
        edit : {
            draft : null,
            rejected : null,
            pending : EDIT.pendingAuthor,
            published : EDIT.authorLocked,
            archived : EDIT.authorLocked,
        },
        delete : {
            draft : null,
            rejected : null,
            pending : DELETE.pendingAuthor,
            published : DELETE.authorLocked,
            archived : DELETE.authorLocked,
        },
        transitions : {
            draft : ['submit'],
            pending : ['withdraw'],
            rejected : ['submit'],
            published : [],
            archived : [],
        },
    },
    {
        name : "contributor, someone else's content",
        viewer : OTHER_CONTRIBUTOR,
        item : contributorItem,
        edit : {
            draft : EDIT.noPermission,
            pending : EDIT.noPermission,
            published : EDIT.noPermission,
            rejected : EDIT.noPermission,
            archived : EDIT.noPermission,
        },
        delete : {
            draft : DELETE.noPermission,
            pending : DELETE.noPermission,
            published : DELETE.noPermission,
            rejected : DELETE.noPermission,
            archived : DELETE.noPermission,
        },
        transitions : { draft : [], pending : [], published : [], rejected : [], archived : [] },
    },
    {
        name : 'admin, own content',
        viewer : ADMIN,
        item : adminItem,
        // admins can edit their own content in any status
        edit : { draft : null, pending : null, published : null, rejected : null, archived : null },
        delete : {
            draft : null,
            rejected : null,
            archived : null,
            pending : DELETE.pendingAuthor,
            published : DELETE.mustArchive,
        },
        transitions : {
            // an admin may publish their own draft directly
            draft : ['submit', 'publish'],
            pending : ['withdraw', 'publish', 'reject'],
            rejected : ['submit'],
            published : ['archive'],
            archived : ['restore'],
        },
    },
    {
        name : "admin, a contributor's content",
        viewer : OTHER_ADMIN,
        item : contributorItem,
        edit : {
            pending : null,
            published : null,
            archived : null,
            rejected : EDIT.rejectedWithAuthor,
            draft : EDIT.draftAuthorOnly,
        },
        delete : {
            rejected : null,
            archived : null,
            published : DELETE.mustArchive,
            pending : DELETE.pendingReject,
            draft : DELETE.draftAuthorOnly,
        },
        transitions : {
            // drafts are private to their author: nothing to do with someone else's draft
            draft : [],
            pending : ['publish', 'reject'],
            rejected : [],
            published : ['archive'],
            archived : ['restore'],
        },
    },
    {
        name : 'signed-out viewer',
        viewer : null,
        item : contributorItem,
        edit : {
            draft : EDIT.noPermission,
            pending : EDIT.noPermission,
            published : EDIT.noPermission,
            rejected : EDIT.noPermission,
            archived : EDIT.noPermission,
        },
        delete : {
            draft : DELETE.noPermission,
            pending : DELETE.noPermission,
            published : DELETE.noPermission,
            rejected : DELETE.noPermission,
            archived : DELETE.noPermission,
        },
        transitions : { draft : [], pending : [], published : [], rejected : [], archived : [] },
    },
];

const complete = () => null;
const transitionsOf = (item:EditorialItem, viewer:Viewer) =>
    getAvailableTransitions(item, viewer, complete).map((t)=>t.transition);

describe.each(SCENARIOS)('$name', (scenario)=>{
    describe.each(STATUSES)('%s', (status)=>{
        const item = scenario.item(status);

        it('edit', ()=>{
            expect(getEditBlockedReason(item, scenario.viewer)).toBe(scenario.edit[status]);
        });

        it('delete', ()=>{
            expect(getDeleteBlockedReason(item, scenario.viewer)).toBe(scenario.delete[status]);
        });

        it('status actions', ()=>{
            expect(transitionsOf(item, scenario.viewer)).toEqual(scenario.transitions[status]);
        });
    });
});

describe('getAvailableTransitions', ()=>{
    it('keeps a fixed order: submit, withdraw, publish, reject, archive, restore', ()=>{
        expect(transitionsOf(adminItem('pending'), ADMIN)).toEqual(['withdraw', 'publish', 'reject']);
    });

    it('marks submit and publish disabled while the item is incomplete', ()=>{
        const item = adminItem('draft');
        const result = getAvailableTransitions(item, ADMIN, ()=>'Add a thumbnail before submitting.');
        expect(result).toEqual([
            { transition : 'submit', disabledReason : 'Add a thumbnail before submitting.' },
            { transition : 'publish', disabledReason : 'Add a thumbnail before submitting.' },
        ]);
    });

    it('never disables other actions for completeness', ()=>{
        const incomplete = ()=>'Incomplete';
        const pending = getAvailableTransitions(contributorItem('pending'), OTHER_ADMIN, incomplete);
        expect(pending).toEqual([
            { transition : 'publish', disabledReason : 'Incomplete' },
            { transition : 'reject', disabledReason : null },
        ]);
        expect(getAvailableTransitions(contributorItem('published'), OTHER_ADMIN, incomplete))
            .toEqual([{ transition : 'archive', disabledReason : null }]);
        expect(getAvailableTransitions(contributorItem('pending'), CONTRIBUTOR, incomplete))
            .toEqual([{ transition : 'withdraw', disabledReason : null }]);
    });

    it('passes the item itself to the completeness check', ()=>{
        const check = vi.fn(()=>null);
        const item = { ...contributorItem('draft'), title : 'My video' };
        getAvailableTransitions(item, CONTRIBUTOR, check);
        expect(check).toHaveBeenCalledWith(item);
    });

    it('asks for completeness only when submit or publish applies', ()=>{
        const check = vi.fn(()=>null);
        getAvailableTransitions(contributorItem('published'), OTHER_ADMIN, check);
        expect(check).not.toHaveBeenCalled();
    });
});

describe('getActionNote', ()=>{
    it('is null when the viewer can both edit and delete', ()=>{
        expect(getActionNote(contributorItem('draft'), CONTRIBUTOR)).toBeNull();
        expect(getActionNote(contributorItem('archived'), OTHER_ADMIN)).toBeNull();
    });

    it("gives the author of pending content one combined note", ()=>{
        expect(getActionNote(contributorItem('pending'), CONTRIBUTOR))
            .toBe('This content is pending review. Withdraw it from review to edit or delete it.');
    });

    it('prefers the edit reason when both are blocked', ()=>{
        expect(getActionNote(contributorItem('published'), CONTRIBUTOR)).toBe(EDIT.authorLocked);
        expect(getActionNote(contributorItem('draft'), OTHER_ADMIN)).toBe(EDIT.draftAuthorOnly);
        expect(getActionNote(contributorItem('draft'), OTHER_CONTRIBUTOR)).toBe(EDIT.noPermission);
    });

    it('falls back to the delete reason when only delete is blocked', ()=>{
        // an admin can edit their own pending item but not delete it
        expect(getActionNote(adminItem('pending'), ADMIN)).toBe(DELETE.pendingAuthor);
        expect(getActionNote(contributorItem('published'), OTHER_ADMIN)).toBe(DELETE.mustArchive);
    });

    it('gives the edit reason when only edit is blocked', ()=>{
        expect(getActionNote(contributorItem('rejected'), OTHER_ADMIN)).toBe(EDIT.rejectedWithAuthor);
    });
});
