import { describe, expect, it } from 'vitest'
import { describeImageDelete } from './imageUsage'
import type { MediaUsage } from '../../types/Media'

const usage = (total:number, published:number) : MediaUsage => ({ total, published, items : [], hidden_count : 0 });

describe('describeImageDelete', ()=>{
    it('waits for the usage data', ()=>{
        expect(describeImageDelete(undefined)).toBe('Checking where this image is used…');
    });

    it('says an unused image can be deleted', ()=>{
        expect(describeImageDelete(usage(0, 0))).toBe("This image isn't used anywhere. Deleting it can't be undone.");
    });

    it('counts published items and mentions the placeholder', ()=>{
        expect(describeImageDelete(usage(2, 1))).toBe(
            'Used by 2 items (1 published). Published items will show a placeholder until a new image is added.'
        );
    });

    it('handles unpublished items, singular and plural', ()=>{
        expect(describeImageDelete(usage(1, 0))).toBe('Used by 1 item. It will have no image until a new one is added.');
        expect(describeImageDelete(usage(3, 0))).toBe('Used by 3 items. They will have no image until a new one is added.');
    });
});
