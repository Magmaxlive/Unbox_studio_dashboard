import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    AlertTriangle, ArrowUpRight, CheckCircle, ClipboardCheck, Clock,
    FileText, Pencil, Plus, UserPlus, Video, XCircle,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useDashboardSummary } from '../../hooks/queries/dashboard'
import { useMarkNotificationRead, useNotifications } from '../../hooks/queries/notifications'
import NotificationItem from '../notifications/NotificationItem'
import { formatWaiting } from '../../utlis/formatWaiting'
import { REVIEW_PATH } from '../../constants/routes'
import type { AttentionItem } from '../../types/Dashboard'
import type { AppNotification } from '../../types/Notifications'

const REVIEW_KIND_LABELS = {
    blog : 'Blog',
    video : 'Video',
    blog_revision : 'Changes to a blog',
    video_revision : 'Changes to a video',
} as const;
import { TOUR_TARGETS } from '../tour/tourSteps'

const ago = (iso:string) => { const t = formatWaiting(iso); return t === 'just now' ? t : `${t} ago`; };

// ── the "Recent Activity" card style, shared by every section ──
const SectionCard = ({ title, subtitle, link, linkLabel = 'view all', children }:{
    title : string;
    subtitle : string;
    link? : string;
    linkLabel? : string;
    children : ReactNode;
}) => (
    <div className="bg-white flex flex-col gap-5 rounded-2xl border border-gray-200 shadow-xl p-5">
        <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
                <h3 className="text-xl font-bold capitalize text-ink">{title}</h3>
                <p className="text-sm text-gray-500 tracking-wide mt-1">{subtitle}</p>
            </div>
            {link && (
                <Link to={link} className="flex shrink-0 items-center capitalize gap-1 text-sm font-semibold text-violet hover:text-violet-deep">
                    {linkLabel} <ArrowUpRight size={16} />
                </Link>
            )}
        </div>
        {children}
    </div>
)

// the round-icon empty state from the original "No recent activity"
const EmptyState = ({ icon, title, text }:{ icon : ReactNode; title : string; text : string }) => (
    <div className="flex flex-col gap-1 py-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EDE7FF] text-violet">
            {icon}
        </div>
        <p className="font-medium text-ink">{title}</p>
        <p className="text-sm text-gray-500">{text}</p>
    </div>
)

const ISSUE : Record<AttentionItem['issue'], { label : string; icon : typeof XCircle; className : string; action : string }> = {
    changes_requested : { label : 'Needs changes', icon : XCircle, className : 'bg-orange-50 text-orange-600', action : 'Fix' },
    upload_failed : { label : 'Upload failed', icon : AlertTriangle, className : 'bg-amber-50 text-amber-600', action : 'Fix' },
    draft : { label : 'Draft', icon : Pencil, className : 'bg-gray-100 text-gray-600', action : 'Continue' },
};

const DashboardPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isAdmin = user?.role === 'admin';

    const { data:summary, isLoading } = useDashboardSummary();
    const { data:notifications } = useNotifications({ page_size : 5 });
    const markRead = useMarkNotificationRead();

    const videos = summary?.counts.videos;
    const blogs = summary?.counts.blogs;
    const show = (n:number | undefined) => (isLoading || n === undefined ? '…' : n);

    const stats = [
        { label : isAdmin ? 'Total videos' : 'My videos', value : show(videos?.total), icon : Video, to : '/videos' },
        { label : isAdmin ? 'Total blogs' : 'My blogs', value : show(blogs?.total), icon : FileText, to : '/blogs' },
        {
            label : 'Pending review',
            value : show(videos && blogs ? videos.pending + blogs.pending : undefined),
            icon : Clock,
            to : isAdmin ? REVIEW_PATH : '/videos?status=pending',
        },
        {
            label : 'Published',
            value : show(videos && blogs ? videos.published + blogs.published : undefined),
            icon : CheckCircle,
            to : '/videos?status=published',
        },
    ];

    const openNotification = (notification:AppNotification) => {
        if (!notification.is_read) markRead.mutate(notification.id);
        if (notification.link) navigate(notification.link);
    }

  return (
    <div className='flex flex-col gap-8'>
        {/* greeting */}
        <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-ink sm:text-3xl capitalize">
                welcome back, <span className="text-violet"> {user?.name} </span>!
            </h1>
            <p className="text-sm text-gray-700 capitalize tracking-wide">Here's what's happening with your content today.</p>
        </div>

        {/* quick actions */}
        <div className="flex flex-wrap gap-3">
            <Link to='/videos/new' className="flex gap-2 cursor-pointer items-center bg-violet rounded-lg px-4 py-3 font-semibold capitalize text-white hover:bg-violet-deep">
                <Plus size={18} /> submit video
            </Link>
            <Link to='/blogs/new' className="flex gap-2 cursor-pointer items-center bg-violet rounded-lg px-4 py-3 font-semibold capitalize text-white hover:bg-violet-deep">
                <Plus size={18} /> submit blog
            </Link>
            {isAdmin && (
                <Link to={REVIEW_PATH} className="flex gap-2 cursor-pointer items-center rounded-lg border border-violet bg-white px-4 py-3 font-semibold capitalize text-violet hover:bg-[#EDE7FF]">
                    <ClipboardCheck size={18} /> review queue
                    {Boolean(summary?.review?.count) && (
                        <span className="rounded-full bg-violet px-2 py-0.5 text-xs text-white">{summary?.review?.count}</span>
                    )}
                </Link>
            )}
        </div>

        {/* stat cards */}
        <div data-tour={TOUR_TARGETS.dashboardStats} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map((item)=>{
                const Icon = item.icon;
                return (
                    <Link key={item.label} to={item.to} className="bg-white flex flex-col gap-3 border-gray-300 p-4 shadow-xl border rounded-lg transition hover:border-violet">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500 capitalize">{item.label}</p>
                            <div className="bg-lightbg p-2 text-violet rounded-xl">
                                <Icon size={20}/>
                            </div>
                        </div>
                        <h1 className="text-3xl font-bold text-ink">{item.value}</h1>
                    </Link>
                )
            })}
        </div>

        {/* admins: what's waiting */}
        {isAdmin && summary?.review && (
            <div data-tour={TOUR_TARGETS.dashboardReview} className={`grid grid-cols-1 gap-5 ${summary.applications ? 'lg:grid-cols-2' : ''}`}>
                <SectionCard
                    title="waiting for review"
                    subtitle={summary.review.count
                        ? `${summary.review.count} waiting · oldest ${summary.review.oldest ? ago(summary.review.oldest) : ''}`
                        : 'Submissions from contributors appear here.'}
                    link={REVIEW_PATH}
                >
                    {summary.review.items.length ? (
                        <ul className="divide-y divide-gray-100">
                            {summary.review.items.map((item)=>(
                                <li key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 py-3">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-ink">{item.title}</p>
                                        <p className="text-xs text-gray-500">
                                            {REVIEW_KIND_LABELS[item.kind]} · {item.contributor_name} · {ago(item.submitted_at)}
                                        </p>
                                    </div>
                                    <Link
                                        to={`${REVIEW_PATH}?view=${item.kind.endsWith('_revision') ? 'revision' : item.kind}:${item.id}`}
                                        className="shrink-0 rounded-lg bg-violet px-3 py-1.5 text-sm font-semibold text-white hover:bg-violet-deep"
                                    >
                                        Review
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState icon={<ClipboardCheck size={22} />} title="All caught up" text="Nothing is waiting for review." />
                    )}
                </SectionCard>

                {/* super admins: applications */}
                {summary.applications && (
                    <SectionCard
                        title="contributor applications"
                        subtitle={summary.applications.count
                            ? `${summary.applications.count} waiting · oldest ${summary.applications.oldest ? ago(summary.applications.oldest) : ''}`
                            : 'New contributor sign-ups appear here.'}
                        link="/admin/users?status=pending"
                    >
                        {summary.applications.count ? (
                            <div className="flex flex-col items-center gap-3 py-2 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EDE7FF] text-violet">
                                    <UserPlus size={22} />
                                </div>
                                <p className="font-medium text-ink">
                                    {summary.applications.count} application{summary.applications.count === 1 ? '' : 's'} to review
                                </p>
                                <Link
                                    to="/admin/users?status=pending"
                                    className="rounded-lg bg-violet px-4 py-2 text-sm font-semibold text-white hover:bg-violet-deep"
                                >
                                    Review applications
                                </Link>
                            </div>
                        ) : (
                            <EmptyState icon={<UserPlus size={22} />} title="No applications" text="New contributor sign-ups will appear here." />
                        )}
                    </SectionCard>
                )}
            </div>
        )}

        {/* everyone: their own work that needs them */}
        {summary && summary.attention.length > 0 && (
            <SectionCard title="needs your attention" subtitle="Your work that's waiting on you.">
                <ul className="divide-y divide-gray-100">
                    {summary.attention.map((item)=>{
                        const issue = ISSUE[item.issue];
                        const Icon = issue.icon;
                        return (
                            <li key={`${item.kind}-${item.id}`} className="flex items-start justify-between gap-3 py-3">
                                <div className="flex min-w-0 gap-3">
                                    <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${issue.className}`}>
                                        <Icon size={18} />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-ink">{item.title}</p>
                                        <p className="text-xs text-gray-500">
                                            {issue.label} · {item.kind === 'blog' ? 'Blog' : 'Video'} · updated {ago(item.updated_at)}
                                        </p>
                                        {item.reason && (
                                            <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-gray-600">{item.reason}</p>
                                        )}
                                    </div>
                                </div>
                                <Link
                                    to={`/${item.kind}s/${item.id}/edit`}
                                    className="shrink-0 rounded-lg bg-violet px-3 py-1.5 text-sm font-semibold text-white hover:bg-violet-deep"
                                >
                                    {issue.action}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </SectionCard>
        )}

        {/* everyone: recent activity (their notifications) */}
        <SectionCard title="recent activity" subtitle="Your latest content updates." link="/notifications">
            {notifications?.results.length ? (
                <div className="-mx-2 divide-y divide-gray-100">
                    {notifications.results.map((notification)=>(
                        <NotificationItem key={notification.id} notification={notification} onOpen={openNotification} compact />
                    ))}
                </div>
            ) : (
                <EmptyState icon={<Clock size={22} />} title="No recent activity" text="Your content activity will appear here." />
            )}
        </SectionCard>
    </div>
  )
}

export default DashboardPage