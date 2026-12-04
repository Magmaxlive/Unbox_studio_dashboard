import api from "./axios";
import type { PaginatedResponse } from "../types/PaginatedResponse";
import type { AppNotification,NotificationFilter } from "../types/Notifications";

export async function getNotifications(filters:NotificationFilter = {}) : Promise<PaginatedResponse<AppNotification>> {
    const response = await api.get<PaginatedResponse<AppNotification>>('/notifications/',{ params : filters });
    return response.data;
}

export async function getUnreadCount() : Promise<number> {
    const response = await api.get<{ count : number }>('/notifications/unread-count/');
    return response.data.count;
}

export async function markNotificationRead(id:string) : Promise<AppNotification> {
    const response = await api.post<AppNotification>(`/notifications/${id}/read/`);
    return response.data;
}

export async function markAllNotificationsRead() : Promise<void> {
    await api.post('/notifications/read-all/');
}