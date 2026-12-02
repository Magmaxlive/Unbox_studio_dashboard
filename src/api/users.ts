import api from "./axios";
import type { User,InviteUserPayload,UserAction,UserCounts,UserFilter } from "../types/Users";
import type { PaginatedResponse } from "../types/PaginatedResponse";

// user fetching
export async function getUsers(filters : UserFilter = {}) : Promise<PaginatedResponse<User>>{
    const response = await api.get<PaginatedResponse<User>>('/auth/users/',{params : filters});
    return response.data;
}

// user counts
export async function getUserCounts() : Promise<UserCounts> {
    const response = await api.get<UserCounts>('/auth/users/counts/');
    return response.data;
}

// invite user
export async function inviteUser(data:InviteUserPayload) : Promise<User> {
    const response = await api.post<User>('/auth/users/',data);
    return response.data;
}

// user actions
export async function runUserAction(id:string, action:UserAction, body:Record<string, unknown> = {}) : Promise<{detail : string}> {
    const response = await api.post<{detail : string}>(`/auth/users/${id}/${action}/`,body);
    return response.data;
}