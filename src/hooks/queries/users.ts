import { useMutation,useQueryClient,useQuery,keepPreviousData } from "@tanstack/react-query";
import { getUsers,getUserCounts,inviteUser,runUserAction } from "../../api/users";
import { isAxiosError } from "axios";
import type { InviteUserPayload,UserAction,UserFilter } from "../../types/Users";

export const UserKeys = {
    all : ['users'] as const ,
    lists : ()=> [...UserKeys.all, 'list'] as const,
    list : (filters:UserFilter) => [...UserKeys.lists(),filters] as const,
    counts : () => [...UserKeys.all, 'counts'] as const,
}


// fetch all users
export function useUsers(filters:UserFilter = {}){
    return useQuery({
       queryKey : UserKeys.list(filters),
       queryFn : ()=> getUsers(filters),
       placeholderData : keepPreviousData,
       // a page that no longer exists won't appear on retry
       retry : (failureCount,error) => 
            !(isAxiosError(error) && error.response?.status === 404) && failureCount < 2,
    })
}


// tab counts and the sidebar badge ; refreshed every minute while open
export function useUserCounts({ enabled = true } : {enabled? : boolean} = {}){
    return useQuery({
        queryKey : UserKeys.counts(),
        queryFn : getUserCounts,
        enabled,
        refetchInterval : 60_000,
    })
}

// invite user
export function useInviteUser(){
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : (data:InviteUserPayload) => inviteUser(data),
        onSuccess : () => {
            queryClient.invalidateQueries({ queryKey : UserKeys.all });
        },
    })
}

// user action
export function useUserAction(){
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : ({id,action,body}:{id:string;action:UserAction; body?:Record<string, unknown>}) => 
            runUserAction(id,action,body),

        // refused actions refresh stale screens too
        onSettled : ()=> {
            queryClient.invalidateQueries({ queryKey : UserKeys.all });
        }
    })
}