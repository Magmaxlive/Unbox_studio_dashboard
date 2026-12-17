import { describe, expect, it } from 'vitest'
import { commentWriter } from './comments'

describe('commentWriter', ()=>{
    it('labels admins with their role', ()=>{
        expect(commentWriter({ author_name : 'Mere', author_role : 'admin', author_is_super_admin : false }))
            .toEqual({ name : 'Mere', role : 'Content admin' });
        expect(commentWriter({ author_name : 'Tama', author_role : 'admin', author_is_super_admin : true }))
            .toEqual({ name : 'Tama', role : 'Super admin' });
    });

    it('shows contributors by name only', ()=>{
        expect(commentWriter({ author_name : 'Aroha', author_role : 'contributor', author_is_super_admin : false }))
            .toEqual({ name : 'Aroha', role : null });
    });

    it('handles a removed account', ()=>{
        expect(commentWriter({ author_name : null, author_role : null, author_is_super_admin : false }))
            .toEqual({ name : 'a removed user', role : null });
    });
});
