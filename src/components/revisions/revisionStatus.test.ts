import { describe, expect, it } from 'vitest'
import type { RevisionStatus } from '../../types/Revisions'
import { REVISION_STATUS_CONFIG, getApproveBlockedReason, isOpenRevision, revisionListLabel } from './revisionStatus'

const STATUSES : RevisionStatus[] = ['draft', 'pending', 'changes_requested', 'rejected', 'approved', 'withdrawn'];

describe('revision status labels', ()=>{
    it('has a chip label for every status', ()=>{
        for (const status of STATUSES) expect(REVISION_STATUS_CONFIG[status].label).toBeTruthy();
        expect(REVISION_STATUS_CONFIG.pending.label).toBe('in review');
        expect(REVISION_STATUS_CONFIG.changes_requested.label).toBe('needs changes');
        expect(REVISION_STATUS_CONFIG.rejected.label).toBe('not accepted');
    });

    it('treats draft, pending and changes requested as open (as the backend does); rejected is closed', ()=>{
        expect(STATUSES.filter(isOpenRevision)).toEqual(['draft', 'pending', 'changes_requested']);
    });

    it('labels list rows for open revisions only', ()=>{
        expect(revisionListLabel('pending')).toBe('Changes in review');
        expect(revisionListLabel('changes_requested')).toBe('Changes need work');
        expect(revisionListLabel('rejected')).toBeNull();
        expect(revisionListLabel('draft')).toBe('Draft changes');
        expect(revisionListLabel('approved')).toBeNull();
        expect(revisionListLabel('withdrawn')).toBeNull();
    });
});

// Mirrors apps/revisions/services.approve(), with the API's messages
describe('getApproveBlockedReason', ()=>{
    const pending = (fileStatus?:string) => ({
        status : 'pending' as RevisionStatus,
        media : fileStatus ? { status : fileStatus } : null,
    });

    it('allows approving pending changes without a new file, or with a ready one', ()=>{
        expect(getApproveBlockedReason(pending())).toBeNull();
        expect(getApproveBlockedReason(pending('ready'))).toBeNull();
    });

    it('waits while the new file is still uploading or processing', ()=>{
        for (const status of ['uploading', 'processing', 'pending']) {
            expect(getApproveBlockedReason(pending(status))).toBe('The new video file is still processing. Approve once it is ready.');
        }
    });

    it('refuses a failed file', ()=>{
        expect(getApproveBlockedReason(pending('failed'))).toBe('The new video file failed. The author needs to upload it again.');
    });

    it('only approves changes in review', ()=>{
        for (const status of ['draft', 'changes_requested', 'rejected', 'approved', 'withdrawn'] as RevisionStatus[]) {
            expect(getApproveBlockedReason({ status, media : null })).toBe('Only changes in review can be approved.');
        }
    });
});
