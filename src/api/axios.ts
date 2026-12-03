import axios from 'axios'
import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import { refreshSession } from "./refresh";
import { getCsrfToken } from './csrf';

const api = axios.create({
    baseURL : import.meta.env.VITE_API_BASE_URL,
    withCredentials: true,
});

const UNSAFE_METHODS = ['post','put','patch','delete'];

api.interceptors.request.use(async (config) => {
    const method = (config.method ?? 'get').toLowerCase();

    if (UNSAFE_METHODS.includes(method)) {
        const token = await getCsrfToken();
        config.headers.set('X-CSRFToken',token);
    }

    return config;
})

// session ended : authContext register a hanlder to log the user out
export type SessionEndReason = 'expired' | 'account_deactivated' | 'pending_approval';

let onSessionEnded : ((reason : SessionEndReason) => void) | null = null;

export function setSessionEndedHandler(handler:((reason:SessionEndReason) => void) | null){
    onSessionEnded = handler
}

// the backend's reason code on the original 401, if any
// the most specific reason found in any of these errors (original 401, refresh, retry)
function reasonFrom(...errors:unknown[]) : SessionEndReason {
    for (const error of errors) {
        if (axios.isAxiosError(error)) {
            const code = (error.response?.data as { code? : string } | undefined)?.code;
            if (code === 'account_deactivated' || code === 'pending_approval') return code;
        }
    }
    return 'expired';
}

let refreshPromise: Promise<void> | null = null;

api.interceptors.response.use(
    (response) => response,

    async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & {
            _retry?: boolean;
        };

                // a retried request refused again: the session can't continue
        if (error.response?.status === 401 && originalRequest?._retry) {
            onSessionEnded?.(reasonFrom(error));
            return Promise.reject(error);
        }

        if (error.response?.status !== 401 || !originalRequest) {
            return Promise.reject(error);
        }

        // dont do refreshing when login, refresh or logout fails
        const url = originalRequest.url ?? "";

        if (url.includes('/auth/login/') || url.includes('/auth/token/refresh/') || url.includes('/auth/logout/')){
            return Promise.reject(error)
        }

        originalRequest._retry = true;

        try {
        //    share one refresh request between  simultaneous 401 response
            if (!refreshPromise){
                refreshPromise = refreshSession().finally(()=>{
                    refreshPromise = null;
                });
            }

            await refreshPromise;

            // retry the original request with the refreshed cookie.
            return api(originalRequest);
                } catch (refreshError) {
            // the session can't be renewed: log out (AuthContext handles it)
            onSessionEnded?.(reasonFrom(refreshError, error));
            return Promise.reject(refreshError)
        }
    }
);

export default api;