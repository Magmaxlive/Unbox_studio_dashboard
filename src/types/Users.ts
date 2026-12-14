export type UserRole = 'admin' | 'contributor' ;
export type UserRoleFilter = UserRole | 'super_admin';
export type UserStatusTab = 'pending' | 'active' | 'deactivated';
export type UserAction = 'approve' | 'decline' | 'deactivate' | 'reactivate' | 'send-password-link' | 'delete';

export interface UserFilter {
    page ? : number;
    search ? : string;
    role? : UserRoleFilter;
    status?: UserStatusTab;
}

export interface User{
    id: string;
    email: string;
    name: string;
    is_super_admin : boolean;
    role: UserRole;
    approval_status : 'pending' | 'approved' ;
    email_verified : boolean;
    is_active : boolean;
    has_password : boolean;
    about : string;
    agreed_to_guidelines_at : string | null ;
    approved_by_name : string | null ;
    approved_at : string | null ;
    date_joined : string;
    last_login : string | null ;
    blog_count : number ;
    video_count : number ;
    upload_count : number;
    tour_version_seen? : number;
}


export interface UserCounts {
    pending : number;
    active : number;
    deactivated : number;
}

export interface InviteUserPayload {
    name : string;
    email : string;
    role ? : UserRole;
}