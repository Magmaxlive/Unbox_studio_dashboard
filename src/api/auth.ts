import api from "./axios";
import { clearCsrfToken,getCsrfHeaders } from "./csrf";
import { refreshSession } from "./refresh";
export { refreshSession };

// user type
export interface AuthUser{
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'contributor';
    is_super_admin : boolean;
    email_notifications : boolean;
    admin_digest_emails? : boolean;
    tour_version_seen? : number;
}

// regitster type
export interface RegisterPayload {
    name : string;
    email : string;
    password : string;
    about : string;
    agree_to_guidelines : boolean;
    website : string;   // honeypot : always empty for real people
}

// login response type
interface LoginResponse {
    message: string;
}

// detail response
interface DetailResponse {
    detail : string;
}

// login api call
export async function login(email: string,password: string) : Promise<void> {
    const headers = await getCsrfHeaders();

    await api.post<LoginResponse>(
        '/auth/login/',
        {email,password},
        {headers}
    );
   
}

// register api call
export async function register(data:RegisterPayload) : Promise<DetailResponse> {
    const response = await api.post<DetailResponse>('/auth/register/',data);
    return response.data;
}


// current user api call
export async function getCurrentUser(): Promise<AuthUser> {
    const response = await api.get<AuthUser>('/auth/me/')
    return response.data;
}


// logout api call
export async function logout():Promise<void> {
    try {
        const headers = await getCsrfHeaders()
        await api.post('/auth/logout/',{},{headers})
    } finally{
        clearCsrfToken();
    }
}

// emails
export async function verifyEmail(uid:string,token:string) : Promise<DetailResponse & {approval_status? : string}> {
    const response = await api.post<DetailResponse>('/auth/verify-email/',{uid,token});
    return response.data;
}


export async function resendVerification(email:string) : Promise<DetailResponse> {
    const response = await api.post<DetailResponse>('/auth/resend-verification/',{email});
    return response.data;
}

// passwords
export async function requestPasswordReset(email:string) : Promise<DetailResponse> {
    const response = await api.post<DetailResponse>('/auth/password-reset/',{email});
    return response.data;
}

export async function confirmPasswordReset(uid:string,token:string,new_password:string) : Promise<DetailResponse> {
    const response = await api.post<DetailResponse>('/auth/password-reset/confirm/',{uid,token,new_password});
    return response.data;
}

// update profile
export async function updateProfile(data:{ name?:string, email_notifications? : boolean , admin_digest_emails? : boolean , tour_version_seen? : number; }) : Promise<AuthUser> {
    const response = await api.patch<AuthUser>('/auth/me/',data);
    return response.data;
}

// change password
export async function changePassword(current_password:string,new_password:string) : Promise<{detail : string}> {
    const response = await api.post<{detail:string}>('/auth/change-password/',{current_password,new_password});
    return response.data;
}

// email change
export async function requestEmailChange(new_email:string,current_password:string) : Promise<{detail : string}> {
    const response = await api.post<{detail:string}>('/auth/change-email/',{new_email,current_password});
    return response.data;
}

// email change confirm
export async function confirmEmailChange(token:string) : Promise<{detail:string; email:string}> {
    const response = await api.post<{detail:string;email:string}>('/auth/change-email/confirm/',{token});
    return response.data;
}