import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import NotificationItem from '../NotificationItem'
import Pagination from '../../ui/Pagination'
import {
    useMarkAllNotificationRead,
    useMarkNotificationRead,
    useNotifications,
    useUnreadCount,
} from '../../../hooks/queries/notifications'
import type { AppNotification, NotificationFilter } from '../../../types/Notifications'

const PAGE_SIZE = 12;

const NotificationsPage = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const pageParam = Number(searchParams.get('page'));
    const page = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1;
    const unreadOnly = searchParams.get('unread') === '1';

    const filters : NotificationFilter = { page };
    if (unreadOnly) filters.unread = 1;

    const { data, isLoading, isError, error, isFetching } = useNotifications(filters);
    const { data:unread = 0 } = useUnreadCount();
    const markRead = useMarkNotificationRead();
    const markAllRead = useMarkAllNotificationRead();

    const notifications = data?.results ?? [];
    const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE);

    const setParams = (changes:Record<string, string | null>, replace = false) => {
        setSearchParams((previous)=>{
            const next = new URLSearchParams(previous);
            Object.entries(changes).forEach(([key, value])=>{ if (value) next.set(key, value); else next.delete(key); });
            return next;
        }, { replace });
    }

    // a page that disappeared (e.g. everything on it marked read, with "unread only"): step back
    const pageGone = page > 1 && isError && isAxiosError(error) && error.response?.status === 404;
    useEffect(()=>{
        if (pageGone) setParams({ page : page > 2 ? String(page - 1) : null }, true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[pageGone, page])

    const handleOpen = (notification:AppNotification) => {
        if (!notification.is_read) markRead.mutate(notification.id);
        if (notification.link) navigate(notification.link);
    }

  return (
    <div className="flex max-w-7xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold sm:text-3xl">Notifications</h1>
            {unread > 0 && (
                <button
                    type="button"
                    onClick={()=>markAllRead.mutate()}
                    disabled={markAllRead.isPending}
                    className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                    Mark all as read
                </button>
            )}
        </div>

        <div className="flex gap-2" role="tablist" aria-label="Show">
            {[{ label : 'All', value : null }, { label : `Unread (${unread})`, value : '1' }].map((tab)=>{
                const selected = (tab.value === '1') === unreadOnly;
                return (
                    <button
                        key={tab.label}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={()=>setParams({ unread : tab.value, page : null })}
                        className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition ${
                            selected ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {tab.label}
                    </button>
                )
            })}
        </div>

        <div className={`rounded-xl border border-gray-200 bg-white p-2 shadow-sm transition-opacity ${isFetching ? 'opacity-70' : ''}`}>
            {isLoading || pageGone ? (
                <p className="px-4 py-10 text-center text-sm text-gray-500">Loading…</p>
            ) : notifications.length ? (
                <div className="divide-y divide-gray-100">
                    {notifications.map((notification)=>(
                        <NotificationItem key={notification.id} notification={notification} onOpen={handleOpen} />
                    ))}
                </div>
            ) : (
                <p className="px-4 py-10 text-center text-sm text-gray-500">
                    {unreadOnly ? 'No unread notifications.' : 'No notifications yet. Updates about your blogs and videos will appear here.'}
                </p>
            )}
        </div>

        <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(next)=>setParams({ page : next > 1 ? String(next) : null })}
            isLoading={isFetching}
        />
    </div>
  )
}

export default NotificationsPage