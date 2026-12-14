import { describe, expect, it } from 'vitest'
import { USER_ROLE_CONFIG, USER_ROLE_FILTER_OPTIONS, USER_ROLE_OPTIONS, getRoleLabel } from './userRole'

describe('getRoleLabel', ()=>{
    it('labels a contributor', ()=>{
        expect(getRoleLabel('contributor')).toBe('Contributor');
    });

    it('labels an admin as a content admin', ()=>{
        expect(getRoleLabel('admin')).toBe('Content admin');
        expect(getRoleLabel('admin', false)).toBe('Content admin');
    });

    it('labels a super admin', ()=>{
        expect(getRoleLabel('admin', true)).toBe('Super admin');
    });

    it('ignores the super admin flag for contributors (only admins can be super admins in the UI)', ()=>{
        expect(getRoleLabel('contributor', true)).toBe('Contributor');
    });

    it('returns an empty label for a missing or unknown role', ()=>{
        expect(getRoleLabel(undefined)).toBe('');
        expect(getRoleLabel('')).toBe('');
        expect(getRoleLabel('owner')).toBe('');
    });
});

describe('role options', ()=>{
    it('lists the two assignable roles with the same labels as getRoleLabel', ()=>{
        expect(USER_ROLE_OPTIONS).toEqual([
            { value : 'admin', label : getRoleLabel('admin') },
            { value : 'contributor', label : getRoleLabel('contributor') },
        ]);
    });

    it('uses the same labels in the role filter', ()=>{
        expect(USER_ROLE_FILTER_OPTIONS).toEqual([
            { value : 'super_admin', label : getRoleLabel('admin', true) },
            { value : 'admin', label : getRoleLabel('admin') },
            { value : 'contributor', label : getRoleLabel('contributor') },
        ]);
    });

    it('has a badge style for each role', ()=>{
        expect(Object.keys(USER_ROLE_CONFIG).sort()).toEqual(['admin', 'contributor']);
        for (const config of Object.values(USER_ROLE_CONFIG)) {
            expect(config.className).toMatch(/\bbg-\S+ text-\S+/);
        }
    });
});
