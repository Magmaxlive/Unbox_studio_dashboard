import { describe, expect, it } from 'vitest'
import { describeHistoryActor, historyChangedFields, historyDot } from './history'

const person = (overrides = {}) => ({
    actor : 'a1', actor_name : 'Mere', actor_role : 'admin' as const, actor_is_super_admin : false, ...overrides,
});

describe('describeHistoryActor', ()=>{
    it('says "You" for the viewer', ()=>{
        expect(describeHistoryActor(person(), 'a1')).toEqual({ name : 'You', role : null });
    });

    it('names admins with their role', ()=>{
        expect(describeHistoryActor(person(), 'c1')).toEqual({ name : 'Mere', role : 'Content admin' });
        expect(describeHistoryActor(person({ actor_is_super_admin : true }), 'c1')).toEqual({ name : 'Mere', role : 'Super admin' });
    });

    it('names contributors without a role, and handles removed accounts', ()=>{
        expect(describeHistoryActor(person({ actor : 'c1', actor_name : 'Aroha', actor_role : 'contributor' }), 'a1'))
            .toEqual({ name : 'Aroha', role : null });
        expect(describeHistoryActor(person({ actor : null, actor_name : null, actor_role : null }), 'a1'))
            .toEqual({ name : 'a removed user', role : null });
    });
});

describe('historyChangedFields', ()=>{
    it('uses readable names and hides fields set automatically', ()=>{
        expect(historyChangedFields(['title', 'source_url', 'provider', 'external_id'])).toBe('title, video link');
        expect(historyChangedFields([])).toBe('');
    });
});

describe('historyDot', ()=>{
    it('colours by event, internal notes amber', ()=>{
        expect(historyDot({ action : 'changes_requested', internal : false })).toBe('bg-orange-500');
        expect(historyDot({ action : 'rejected', internal : false })).toBe('bg-red-500');
        expect(historyDot({ action : 'comment', internal : true })).toBe('bg-amber-400');
    });
});
