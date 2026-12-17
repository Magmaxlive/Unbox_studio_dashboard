import { describe, expect, it } from 'vitest'
import { featuredPlacement, fromLocalInput, moveTo, toLocalInput } from './featured'

describe('moveTo', ()=>{
    const ids = ['a', 'b', 'c', 'd'];

    it('moves an item down or up to where it was dropped', ()=>{
        expect(moveTo(ids, 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
        expect(moveTo(ids, 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
    });

    it('returns the same list when nothing moves', ()=>{
        expect(moveTo(ids, 'b', 'b')).toBe(ids);
        expect(moveTo(ids, 'x', 'b')).toBe(ids);
    });
});

describe('local date input', ()=>{
    it('round-trips through the input value', ()=>{
        const iso = new Date(2027, 0, 15, 9, 30).toISOString();
        expect(toLocalInput(iso)).toBe('2027-01-15T09:30');
        expect(fromLocalInput('2027-01-15T09:30')).toBe(iso);
    });

    it('treats empty as no end date', ()=>{
        expect(toLocalInput(null)).toBe('');
        expect(fromLocalInput('')).toBeNull();
    });
});

describe('featuredPlacement', ()=>{
    const home = new Set(['a']);
    it('says where a featured video stands', ()=>{
        expect(featuredPlacement({ id : 'a', is_expired : false }, home)).toBe('on_home');
        expect(featuredPlacement({ id : 'b', is_expired : false }, home)).toBe('waiting');
        expect(featuredPlacement({ id : 'a', is_expired : true }, home)).toBe('expired');
    });
});
