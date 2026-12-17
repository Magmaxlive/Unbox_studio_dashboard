import { AlertTriangle, CheckCircle, ImageOff, Inbox, MessageSquare, Pencil, RotateCcw, Trash2, UserPlus, XCircle } from 'lucide-react'
import type { AppNotification,NotificationKind } from "../../types/Notifications"
import { formatWaiting } from "../../utlis/formatWaiting"

const KIND_STYLE : Record<NotificationKind,{ icon : typeof CheckCircle; className : string }> = {
    published : { icon : CheckCircle, className : 'bg-green-50 text-green-600' },
    changes_requested : { icon : RotateCcw, className : 'bg-orange-50 text-orange-600' },
    rejected : { icon : XCircle, className : 'bg-red-50 text-red-600' },
    edited : { icon : Pencil, className : 'bg-blue-50 text-blue-600' },
    deleted : { icon : Trash2, className : 'bg-gray-100 text-gray-500' },
    video_failed : { icon : AlertTriangle, className : 'bg-amber-50 text-amber-600' },
    submitted : { icon : Inbox, className : 'bg-violet-50 text-violet-600' },
    new_application : { icon : UserPlus, className : 'bg-amber-50 text-amber-600' },
    image_removed : { icon : ImageOff, className : 'bg-amber-50 text-amber-600' },
    comment : { icon : MessageSquare, className : 'bg-blue-50 text-blue-600' },
};

const timeAgo = (iso:string) => {
    const text = formatWaiting(iso);
    return text === 'just now' ? text : `${text} ago`;
}

interface NotificationItemProps {
    notification : AppNotification;
    onOpen : (notifcation : AppNotification) => void;
    compact? : boolean;
}

const NotificationItem = ({notification,onOpen,compact=false}:NotificationItemProps) => {
    const { icon:Icon , className } = KIND_STYLE[notification.kind as NotificationKind] ?? KIND_STYLE.edited;
  return (
     <button
        type="button"
        onClick={()=>onOpen(notification)}
        className={`flex w-full cursor-pointer items-start gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-gray-50 ${
            notification.is_read ? '' : 'bg-violet/5'
        }`}
    >
        <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${className}`}>
            <Icon size={16} />
        </span>

        <span className="min-w-0 flex-1">
            <span className={`block text-sm ${notification.is_read ? 'text-gray-700' : 'font-semibold text-gray-900'}`}>
                {notification.title}
            </span>
            {notification.message && (
                <span className={`mt-0.5 block whitespace-pre-line text-xs text-gray-500 ${compact ? 'line-clamp-2' : ''}`}>
                    {notification.message}
                </span>
            )}
            <time dateTime={notification.created_at} className="mt-1 block text-xs text-gray-400">
                {timeAgo(notification.created_at)}
            </time>
        </span>

        {!notification.is_read && (
            <span className="mt-2 size-2 shrink-0 rounded-full bg-violet" aria-label="Unread" />
        )}
    </button>
  )
}

export default NotificationItem
