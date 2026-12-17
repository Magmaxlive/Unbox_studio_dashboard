import type { OpenRevisionSummary } from "./Revisions";

// changes_requested: back with the author to fix and resubmit; rejected: final
export type BlogStatus = | "draft" | "pending" | "published" | "changes_requested" | "rejected" | "archived";

export type BlogTransition = | 'submit' | 'withdraw' | 'publish' | 'request_changes' | 'reject' | 'archive' | 'restore';

// the URL segment for a transition, e.g. request_changes -> request-changes
export const transitionPath = (transition:BlogTransition) => transition.replace('_', '-');

export interface BlogFilter{
    page?:number;
    status?:BlogStatus;
    status_in?:string;
    category?:string;
    category_slug?:string;
    search?:string;
    ordering?:string;
    created_after?:string;
    created_before?:string;
    page_size?:number;
}

export interface BlogCategorySummary{
    id:string;
    name:string;
    color_hex:string;
    text_color_hex:string;
}

export interface Blog{
    id : string;
    contributor : string;
    contributor_name : string;
    category : string | null;
    category_detail: BlogCategorySummary | null;
    title : string;
    slug : string;
    content : string;
    excerpt : string;
    cover_image : string | null;
    cover_image_detail : BlogCoverImage | null;
    status : BlogStatus;
    reviewed_by : string | null;
    reviewed_at : string | null;
    rejection_reason : string;
    published_at : string | null;
    // the author changed it while in review (cleared when submitted again)
    edited_after_submission_at : string | null;
    // the author's proposed changes (published or archived only), if this user may see them
    open_revision : OpenRevisionSummary | null;
    created_at : string;
    updated_at : string;
    submitted_at : string | null;
}

export interface BlogPayload{
    category : string | null;
    title : string;
    content : string;
    excerpt : string;
    cover_image : string | null;
}

export interface BlogCoverImage{
    id:string;
    url:string | null;
    thumbnail_url : string | null;
    width : number | null;
    height : number | null;
    alt_text : string;
}

export type BlogBulkAction = "archive" | "restore" | "delete";

export interface BulkResult{
    succeeded : string[];
    skipped : { id : string; title : string; reason : string }[];
}