import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { TOUR_TARGETS } from '../tour/tourSteps'
import NotificationItem from './NotificationItem'
import {
    useMarkAllNotificationRead,
    useMarkNotificationRead,
    useNotifications,
    useUnreadCount,
} from '../../hooks/queries/notifications'
import type { AppNotification } from '../../types/Notifications'

const PANEL_SIZE = 8;

const NotificationBell = () => {
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);

    const { data:unread = 0 } = useUnreadCount();
    // the list is only fetched while the panel is open
    const { data, isLoading } = useNotifications({ page_size : PANEL_SIZE , unread : 1 }, { enabled : isOpen });
    const markRead = useMarkNotificationRead();
    const markAllRead = useMarkAllNotificationRead();

    const notifications = data?.results ?? [];

    // close on outside click and Escape
    useEffect(()=>{
        if (!isOpen) return;
        const handleClick = (event:MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(event.target as Node)) setIsOpen(false);
        };
        const handleKey = (event:KeyboardEvent) => { if (event.key === 'Escape') setIsOpen(false); };
        document.addEventListener('mousedown', handleClick);
        document.addEventListener('keydown', handleKey);
        return ()=>{
            document.removeEventListener('mousedown', handleClick);
            document.removeEventListener('keydown', handleKey);
        };
    },[isOpen])

    const handleOpen = (notification:AppNotification) => {
        if (!notification.is_read) markRead.mutate(notification.id);
        setIsOpen(false);
        if (notification.link) navigate(notification.link);
    }

  return (
    <div className="relative" ref={panelRef}>
        <button
            type="button"
            onClick={()=>setIsOpen((open)=>!open)}
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            aria-expanded={isOpen}
            data-tour={TOUR_TARGETS.notificationsBell}
            className="relative cursor-pointer rounded-full p-3 text-gray-800 transition hover:bg-gray-200"
        >
            <Bell size={20} />
            {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-5 text-white">
                    {unread > 99 ? '99+' : unread}
                </span>
            )}
        </button>

        {isOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl shadow-black/10">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                    <h2 className="text-sm font-semibold text-gray-900">Notifications</h2>
                    {unread > 0 && (
                        <button
                            type="button"
                            onClick={()=>markAllRead.mutate()}
                            disabled={markAllRead.isPending}
                            className="cursor-pointer text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
                        >
                            Mark all as read
                        </button>
                    )}
                </div>

                <div className="max-h-[60vh] overflow-y-auto p-1">
                    {isLoading ? (
                        <p className="px-4 py-8 text-center text-sm text-gray-500">Loading…</p>
                    ) : notifications.length ? (
                        notifications.map((notification)=>(
                            <NotificationItem key={notification.id} notification={notification} onOpen={handleOpen} compact />
                        ))
                    ) : (
                        <p className="px-4 py-8 text-center text-sm text-gray-500">
                            No new notifications. You're all caught up.
                        </p>
                    )}
                </div>

                <Link
                    to="/notifications"
                    onClick={()=>setIsOpen(false)}
                    className="block border-t border-gray-100 px-4 py-3 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                    {unread > notifications.length
                        ? `View all ${unread} unread`
                        : 'View all notifications'}
                </Link>
            </div>
        )}
    </div>
  )
}

export default NotificationBell