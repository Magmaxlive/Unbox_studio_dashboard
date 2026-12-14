import axios from 'axios'
import { MutationCache, QueryClient } from '@tanstack/react-query'

// A mutation got 404 (the item was deleted, e.g. in another tab) or 409 (it changed
// elsewhere): what's on screen is out of date.
const STALE_DATA_STATUSES = [404, 409];

export const isStaleDataError = (error:unknown) : boolean =>
    axios.isAxiosError(error) && STALE_DATA_STATUSES.includes(error.response?.status ?? 0);

/**
 * The app's QueryClient. Any failed mutation that shows the data is stale refreshes
 * every query (lists and detail views alike), once and centrally, so individual
 * mutation hooks don't need their own handling. Each hook's onError (the toast) still runs.
 */
export function createQueryClient() : QueryClient {
    const queryClient : QueryClient = new QueryClient({
        mutationCache : new MutationCache({
            onError : (error)=>{
                if (isStaleDataError(error)) void queryClient.invalidateQueries();
            },
        }),
    });
    return queryClient;
}
