import { describe, expect, it } from 'vitest'
import type { BlogStatus } from '../../types/Blogs'
import {
    getDeleteBlockedReason,
    getEditBlockedReason,
    getAvailableTransitions,
    type Viewer,
} from '../editorial/editorialPermissions'
import {
    BLOG_NOUN,
    VIDEO_NOUN,
    getAvailableBulkModes,
    getBulkModeConfig,
    pluralise,
    type BulkMode,
} from './bulkActions'

describe('pluralise', ()=>{
    it.each([
        [0, '0 videos'],
        [1, '1 video'],
        [2, '2 videos'],
        [25, '25 videos'],
    ])('%i -> %s', (count, text)=>{
        expect(pluralise(count, VIDEO_NOUN)).toBe(text);
    });

    it('uses the noun it is given', ()=>{
        expect(pluralise(1, BLOG_NOUN)).toBe('1 blog');
        expect(pluralise(3, BLOG_NOUN)).toBe('3 blogs');
    });
});

describe('getAvailableBulkModes', ()=>{
    it('gives admins every mode', ()=>{
        expect(getAvailableBulkModes(true)).toEqual(['archive', 'restore', 'category', 'delete']);
    });

    it('gives contributors only category and delete (archive/restore are admin-only on the API)', ()=>{
        expect(getAvailableBulkModes(false)).toEqual(['category', 'delete']);
    });
});

describe('getBulkModeConfig', ()=>{
    // which statuses each mode lists, per role
    it.each([
        ['archive', true, ['published']],
        ['restore', true, ['archived']],
        ['category', true, ['draft', 'pending', 'published', 'archived']],
        ['category', false, ['draft', 'changes_requested']],
        ['delete', true, ['draft', 'changes_requested', 'rejected', 'archived']],
        ['delete', false, ['draft', 'changes_requested', 'rejected']],
    ] as [BulkMode, boolean, BlogStatus[]][])('%s (admin: %s) lists %j', (mode, isAdmin, statuses)=>{
        expect(getBulkModeConfig(mode, isAdmin, BLOG_NOUN).statuses).toEqual(statuses);
    });

    it.each([
        ['archive', 'Archive', 'Archive', 'Archived', true],
        ['restore', 'Restore', 'Restore', 'Restored', false],
        ['category', 'Change category', 'Move', 'Moved', false],
        ['delete', 'Delete', 'Delete', 'Deleted', true],
    ] as [BulkMode, string, string, string, boolean][])(
        '%s wording and danger flag',
        (mode, label, verb, pastTense, danger)=>{
            const config = getBulkModeConfig(mode, true, VIDEO_NOUN);
            expect(config).toMatchObject({ label, verb, pastTense, danger });
        },
    );

    it('names the content type in every description', ()=>{
        for (const mode of getAvailableBulkModes(true)) {
            for (const isAdmin of [true, false]) {
                expect(getBulkModeConfig(mode, isAdmin, VIDEO_NOUN).description).toContain('videos');
                expect(getBulkModeConfig(mode, isAdmin, BLOG_NOUN).description).toContain('blogs');
            }
        }
    });

    it('describes each role\'s own scope', ()=>{
        expect(getBulkModeConfig('category', true, BLOG_NOUN).description)
            .toBe('Select blogs to move to another category: your drafts, or any pending, published or archived blog.');
        expect(getBulkModeConfig('category', false, BLOG_NOUN).description)
            .toBe('Select your drafts, or blogs sent back for changes, to move to another category.');
        expect(getBulkModeConfig('delete', true, VIDEO_NOUN).description)
            .toBe('Select videos to delete permanently: your drafts, or any video that was sent back, rejected or archived. This cannot be undone.');
        expect(getBulkModeConfig('delete', false, VIDEO_NOUN).description)
            .toBe('Select your drafts, or videos sent back or rejected, to delete permanently. This cannot be undone.');
    });

    it('warns that delete cannot be undone, for both roles', ()=>{
        expect(getBulkModeConfig('delete', true, BLOG_NOUN).description).toContain('This cannot be undone.');
        expect(getBulkModeConfig('delete', false, BLOG_NOUN).description).toContain('This cannot be undone.');
    });
});

// The bulk lists must never offer an item the single-item rules would refuse.
// "draft" in a bulk list means the viewer's own drafts (others' drafts are never visible).
describe('bulk statuses agree with the single-item rules', ()=>{
    const ME_ADMIN : Viewer = { id : 'me', role : 'admin' };
    const ME_CONTRIBUTOR : Viewer = { id : 'me', role : 'contributor' };
    const owner = (status:BlogStatus) => (status === 'draft' ? 'me' : 'someone-else');
    const itemFor = (status:BlogStatus, mine:boolean) => ({ status, contributor : mine ? 'me' : 'someone-else' });

    it('admin: change category', ()=>{
        for (const status of getBulkModeConfig('category', true, BLOG_NOUN).statuses) {
            expect(getEditBlockedReason({ status, contributor : owner(status) }, ME_ADMIN)).toBeNull();
        }
    });

    it('admin: delete', ()=>{
        for (const status of getBulkModeConfig('delete', true, BLOG_NOUN).statuses) {
            expect(getDeleteBlockedReason({ status, contributor : owner(status) }, ME_ADMIN)).toBeNull();
        }
    });

    it('contributor: only their own items, and the rules allow each status', ()=>{
        for (const status of getBulkModeConfig('category', false, BLOG_NOUN).statuses) {
            expect(getEditBlockedReason(itemFor(status, true), ME_CONTRIBUTOR)).toBeNull();
        }
        for (const status of getBulkModeConfig('delete', false, BLOG_NOUN).statuses) {
            expect(getDeleteBlockedReason(itemFor(status, true), ME_CONTRIBUTOR)).toBeNull();
        }
    });

    it('admin: archive and restore match the archive / restore transitions', ()=>{
        const can = (status:BlogStatus, transition:'archive' | 'restore') =>
            getAvailableTransitions(itemFor(status, false), ME_ADMIN, ()=>null)
                .some((t)=>t.transition === transition);

        expect(getBulkModeConfig('archive', true, BLOG_NOUN).statuses.every((s)=>can(s, 'archive'))).toBe(true);
        expect(getBulkModeConfig('restore', true, BLOG_NOUN).statuses.every((s)=>can(s, 'restore'))).toBe(true);
    });
});
