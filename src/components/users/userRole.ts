import type { UserRole,UserRoleFilter } from "../../types/Users";

interface UserRoleConfig{
    label : string;
    className : string;
}

export const USER_ROLE_CONFIG : Record<UserRole,UserRoleConfig> = {
    admin : {
        label : 'Content Admin',
        className : 'bg-green-50 text-green-700'
    },
    contributor : {
        label : 'Contributor',
        className : 'bg-gray-100 text-gray-700'
    },
}

export function getRoleLabel (role : string | undefined, isSuperAdmin = false) : string {
    if (role === 'admin') return isSuperAdmin ? 'Super Admin' : 'Content Admin';
    if (role === 'contributor') return 'Contributor';
    return '';
}

export const USER_ROLE_OPTIONS = (Object.keys(USER_ROLE_CONFIG) as UserRole[]).map(
    (role)=>({
        value : role,
        label : USER_ROLE_CONFIG[role].label
    })
)

export const USER_ROLE_FILTER_OPTIONS : { value : UserRoleFilter; label : string }[] = [
    { value : 'super_admin', label : 'Super admin' },
    { value : 'admin', label : 'Content admin' },
    { value : 'contributor', label : 'Contributor' },
];