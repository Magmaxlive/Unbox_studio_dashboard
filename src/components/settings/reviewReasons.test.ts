import { describe, expect, it } from 'vitest'
import { moveId } from './reviewReasons'

describe('moveId', ()=>{
    const ids = ['a', 'b', 'c'];

    it('moves an item up or down by one', ()=>{
        expect(moveId(ids, 1, -1)).toEqual(['b', 'a', 'c']);
        expect(moveId(ids, 1, 1)).toEqual(['a', 'c', 'b']);
    });

    it('leaves the list alone at the ends', ()=>{
        expect(moveId(ids, 0, -1)).toBe(ids);
        expect(moveId(ids, 2, 1)).toBe(ids);
        expect(moveId(ids, 5, -1)).toBe(ids);
    });

    it('does not change the original list', ()=>{
        moveId(ids, 0, 1);
        expect(ids).toEqual(['a', 'b', 'c']);
    });
});
