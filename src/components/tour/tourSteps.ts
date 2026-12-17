import type { Side } from "driver.js"
import { REVIEW_PATH } from "../../constants/routes"

// Raise this when the tour changes enough that everyone should see it again
export const TOUR_VERSION = 1

/**
 * Every data-tour name the tour points at, in one place.
 * Components use these as `data-tour={TOUR_TARGETS.x}`; never target by CSS class.
 * Only page-level UI (headers, filters, tabs, form fields): a new user has no content,
 * so nothing here may depend on a row or item existing.
 */
export const TOUR_TARGETS = {
    // header
    notificationsBell : 'notifications-bell',
    // dashboard home
    dashboardStats : 'dashboard-stats',
    dashboardReview : 'dashboard-review',
    // videos list
    videosFilters : 'videos-filters',
    videosNew : 'videos-new',
    videosBulk : 'videos-bulk',
    // video form (/videos/new)
    videoType : 'video-type',
    videoMedia : 'video-media',
    videoThumbnail : 'video-thumbnail',
    videoCategory : 'video-category',
    videoActions : 'video-actions',
    // blogs list
    blogsHeader : 'blogs-header',
    // review
    reviewTabs : 'review-tabs',
    reviewQueue : 'review-queue',
    // categories
    categoriesHeader : 'categories-header',
    // users (super admins)
    usersTabs : 'users-tabs',
    usersInvite : 'users-invite',
    usersRolesGuide : 'users-roles-guide',
    // settings
    settingsNotifications : 'settings-notifications',
} as const

export interface TourStep {
    // the page this step is on; omitted = whatever page the tour is on (e.g. the header)
    route? : string;
    // a TOUR_TARGETS value; omitted = a centred popover
    target? : string;
    title : string;
    description : string;
    side? : Side;
}

export interface TourUser {
    name? : string;
    role : string;
    is_super_admin? : boolean;
}

const HOME = '/dashboard'
const VIDEOS = '/videos'
const NEW_VIDEO = '/videos/new'
const BLOGS = '/blogs'
const CATEGORIES = '/categories'
const USERS = '/admin/users'
const SETTINGS = '/settings'

const T = TOUR_TARGETS

const firstName = (name?:string) => (name ?? '').trim().split(/\s+/)[0] ?? ''

const welcomeTitle = (user:TourUser) => {
    const first = firstName(user.name);
    return first ? `Welcome to Unbox, ${first}` : 'Welcome to Unbox';
}

const doneStep : TourStep = {
    title : "You're all set",
    description : 'You can take this tour again any time from Settings.',
}

const contributorSteps = (user:TourUser) : TourStep[] => [
    {
        route : HOME,
        title : welcomeTitle(user),
        description : "Unbox is where you share short videos and stories about New Zealand. Here's a quick look around.",
    },
    {
        route : HOME,
        target : T.dashboardStats,
        title : 'Your content at a glance',
        description : "How many videos and blogs you have, what's waiting for review and what's published. Click a card to open that list.",
        side : 'bottom',
    },
    {
        route : VIDEOS,
        target : T.videosFilters,
        title : 'Your videos',
        description : 'Search your videos, or filter them by status, type, category or date.',
        side : 'bottom',
    },
    {
        route : VIDEOS,
        target : T.videosNew,
        title : 'Add a video',
        description : "Start a new video from here. Let's look at the form.",
        side : 'bottom',
    },
    {
        route : NEW_VIDEO,
        target : T.videoType,
        title : 'Upload or embed',
        description : 'Upload an MP4 or MOV up to 60 seconds and 500 MB, or embed a video from YouTube, Vimeo, TikTok or Instagram.',
        side : 'left',
    },
    {
        route : NEW_VIDEO,
        target : T.videoMedia,
        title : 'Your video',
        description : 'Choose the file or paste the link here. For uploads, the draft is saved first and then the upload starts.',
        side : 'top',
    },
    {
        route : NEW_VIDEO,
        target : T.videoThumbnail,
        title : 'Thumbnail',
        description : "The image shown on video cards. You'll need one before you can submit.",
        side : 'left',
    },
    {
        route : NEW_VIDEO,
        target : T.videoCategory,
        title : 'Category',
        description : 'Pick where your video belongs. A category is also needed before you submit.',
        side : 'left',
    },
    {
        route : NEW_VIDEO,
        target : T.videoActions,
        title : 'Save a draft, then submit',
        description : 'Your video stays a draft until you submit it for review. A Content admin then publishes your video or sends it back with a note, so you can fix it and submit again. You can still edit it while it\'s in review. Once it\'s published, you can suggest changes: they go live after an admin approves them.',
        side : 'left',
    },
    {
        route : BLOGS,
        target : T.blogsHeader,
        title : 'Blogs',
        description : 'Write stories to go with your videos. Blogs go through the same draft, review and publish steps.',
        side : 'bottom',
    },
    {
        target : T.notificationsBell,
        title : 'Notifications',
        description : "We'll let you know here when something is published, needs changes or isn't accepted.",
        side : 'bottom',
    },
    {
        route : SETTINGS,
        target : T.settingsNotifications,
        title : 'Settings',
        description : 'Update your name, email and password, and choose which emails you get.',
        side : 'top',
    },
    doneStep,
]

const adminSteps = (user:TourUser) : TourStep[] => {
    const isSuperAdmin = Boolean(user.is_super_admin);

    const steps : TourStep[] = [
        {
            route : HOME,
            title : welcomeTitle(user),
            description : `You're signed in as a ${isSuperAdmin ? 'Super admin' : 'Content admin'}. Here's a quick look at the tools for managing content${isSuperAdmin ? ' and contributors' : ''}.`,
        },
        {
            route : HOME,
            target : T.dashboardReview,
            title : 'What needs you',
            description : isSuperAdmin
                ? 'Submissions waiting for review show here, oldest first, next to new contributor applications.'
                : 'Submissions waiting for review show here, oldest first.',
            side : 'bottom',
        },
        {
            route : REVIEW_PATH,
            target : T.reviewTabs,
            title : 'Review queue',
            description : 'Everything contributors submit comes here, including changes to published content. Switch between all items, blogs, videos or changes.',
            side : 'bottom',
        },
        {
            route : REVIEW_PATH,
            target : T.reviewQueue,
            title : 'Publish, send back or reject',
            description : 'Open an item to check it. Publish it, request changes (the contributor fixes it and resubmits), or reject it (final). Both need a reason. For changes to published content, you see the live version beside the proposed one.',
            side : 'top',
        },
        {
            route : VIDEOS,
            target : T.videosFilters,
            title : 'All videos',
            description : 'Search every video on Unbox, or filter by status, type, category or date.',
            side : 'bottom',
        },
        {
            route : VIDEOS,
            target : T.videosBulk,
            title : 'Bulk actions',
            description : 'Pick an action to select several videos and archive, restore, recategorise or delete them in one go. Blogs work the same way.',
            side : 'bottom',
        },
        {
            route : CATEGORIES,
            target : T.categoriesHeader,
            title : 'Categories',
            description : 'Create and edit the categories content is filed under. Before retiring one, use Move content to move all its blogs and videos to another category.',
            side : 'bottom',
        },
    ];

    // the Users page is for Super admins only (same rule as the route and sidebar)
    if (isSuperAdmin) {
        steps.push(
            {
                route : USERS,
                target : T.usersTabs,
                title : 'Users',
                description : 'New contributor applications wait under Pending for you to approve or decline. Active and Deactivated list everyone else.',
                side : 'bottom',
            },
            {
                route : USERS,
                target : T.usersInvite,
                title : 'Invite people',
                description : 'Invite someone by email as a Contributor or a Content admin.',
                side : 'bottom',
            },
            {
                route : USERS,
                target : T.usersRolesGuide,
                title : 'How roles work',
                description : 'A short guide to what Contributors, Content admins and Super admins can each do.',
                side : 'bottom',
            },
        );
    }

    steps.push(
        {
            target : T.notificationsBell,
            title : 'Notifications',
            description : "New submissions show up here. You'll also get a daily summary email when something is waiting, which you can turn off in Settings.",
            side : 'bottom',
        },
        {
            route : SETTINGS,
            target : T.settingsNotifications,
            title : 'Settings',
            description : 'Update your profile and password, and choose which emails you get, including the daily summary.',
            side : 'top',
        },
        doneStep,
    );

    return steps;
}

export const buildTourSteps = (user:TourUser) : TourStep[] =>
    user.role === 'admin' ? adminSteps(user) : contributorSteps(user)
