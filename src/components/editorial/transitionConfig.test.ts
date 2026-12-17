import { describe, expect, it } from 'vitest'
import type { BlogTransition } from '../../types/Blogs'
import { BLOG_NOUN, VIDEO_NOUN } from '../bulk/bulkActions'
import { buildTransitionConfig } from './transitionConfig'

const TRANSITIONS : BlogTransition[] = ['submit', 'withdraw', 'publish', 'request_changes', 'reject', 'archive', 'restore'];

describe('buildTransitionConfig', ()=>{
    it('covers every transition, and nothing else', ()=>{
        expect(Object.keys(buildTransitionConfig(BLOG_NOUN)).sort()).toEqual([...TRANSITIONS].sort());
    });

    it('uses the same labels for every content type', ()=>{
        const labels = (map:ReturnType<typeof buildTransitionConfig>) =>
            TRANSITIONS.map((transition)=>map[transition].label);
        const expected = ['Submit for review', 'Withdraw', 'Publish', 'Request changes', 'Reject', 'Archive', 'Restore'];

        expect(labels(buildTransitionConfig(BLOG_NOUN))).toEqual(expected);
        expect(labels(buildTransitionConfig(VIDEO_NOUN))).toEqual(expected);
    });

    it.each([
        ['submit', 'Video submitted for review'],
        ['withdraw', 'Video withdrawn from review'],
        ['publish', 'Video published'],
        ['request_changes', 'Video sent back to the author'],
        ['reject', 'Video rejected'],
        ['archive', 'Video archived'],
        ['restore', 'Video restored'],
    ] as [BlogTransition, string][])('%s success message names the content type', (transition, message)=>{
        expect(buildTransitionConfig(VIDEO_NOUN)[transition].successMessage).toBe(message);
    });

    it('capitalises only the first letter of the noun in success messages', ()=>{
        const config = buildTransitionConfig({ singular : 'blog post', plural : 'blog posts' });
        expect(config.publish.successMessage).toBe('Blog post published');
    });

    it('asks to confirm publishing, since it goes public', ()=>{
        expect(buildTransitionConfig(BLOG_NOUN).publish.confirm).toEqual({
            title : 'publish blog?',
            description : 'It will be visible on the public website.',
            confirmText : 'publish',
            variant : 'default',
        });
    });

    it('asks to confirm archiving, as a danger action', ()=>{
        expect(buildTransitionConfig(VIDEO_NOUN).archive.confirm).toEqual({
            title : 'archive video?',
            description : 'It will be removed from the public website. You can restore it later.',
            confirmText : 'archive',
            variant : 'danger',
        });
    });

    it('has no generic confirm for request changes or reject: their own dialog collects the required reason', ()=>{
        expect(buildTransitionConfig(BLOG_NOUN).request_changes.confirm).toBeUndefined();
        expect(buildTransitionConfig(BLOG_NOUN).reject.confirm).toBeUndefined();
    });

    it.each(['submit', 'withdraw', 'restore'] as BlogTransition[])('%s runs without a confirm step', (transition)=>{
        expect(buildTransitionConfig(BLOG_NOUN)[transition].confirm).toBeUndefined();
    });

    it('gives every button a solid background with white text', ()=>{
        const config = buildTransitionConfig(BLOG_NOUN);
        for (const transition of TRANSITIONS) {
            expect(config[transition].className).toMatch(/\bbg-\S+/);
            expect(config[transition].className).toContain('text-white');
        }
    });

    it('builds a fresh object each time (callers may not share mutations)', ()=>{
        expect(buildTransitionConfig(BLOG_NOUN)).not.toBe(buildTransitionConfig(BLOG_NOUN));
        expect(buildTransitionConfig(BLOG_NOUN)).toEqual(buildTransitionConfig(BLOG_NOUN));
    });
});
