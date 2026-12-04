import { keepPreviousData,useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { getNotifications,getUnreadCount,markAllNotificationsRead,markNotificationRead } from "../../api/notifications";
import type { NotificationFilter } from "../../types/Notifications";


export const notificationKeys = {
    all : ['notifications'] as const,
    lists : () => [...notificationKeys.all, 'list'] as const,
    list : (filters:NotificationFilter)  => [...notificationKeys.lists(), filters] as const,
    unreadCount : () => [...notificationKeys.all, 'unread-count'] as const,
};


export function useUnreadCount(){
    return useQuery({
        queryKey : notificationKeys.unreadCount(),
        queryFn : getUnreadCount,
        refetchInterval : 30_000,
    });
}

export function useNotifications(filters:NotificationFilter, { enabled = true }:{ enabled? : boolean } = {}){
    return useQuery({
        queryKey : notificationKeys.list(filters),
        queryFn : ()=> getNotifications(filters),
        enabled,
        placeholderData : keepPreviousData,
        retry : (failureCount,error) => 
            !(isAxiosError(error) && error.response?.status === 404) && failureCount < 2,
    });
}

export function useMarkNotificationRead(){
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : (id:string) => markNotificationRead(id),
        onSettled : () => queryClient.invalidateQueries({ queryKey : notificationKeys.all }),
    });
}

export function useMarkAllNotificationRead(){
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : markAllNotificationsRead,
        onSettled : () => queryClient.invalidateQueries({ queryKey : notificationKeys.all }),
    })
}