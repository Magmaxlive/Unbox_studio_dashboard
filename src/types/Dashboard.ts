export interface StatusCounts {
    total : number;
    draft : number;
    pending : number;
    published : number;
    changes_requested : number;
    rejected : number;
    archived : number;
}

export interface AttentionItem {
    kind : 'blog' | 'video';
    id : string;
    title : string;
    // sent back to fix (a final rejection needs nothing, so it isn't listed)
    issue : 'changes_requested' | 'upload_failed' | 'draft';
    reason : string;
    updated_at : string;
}

export interface ReviewItem {
    // *_revision: proposed changes to a published or archived item (id: the revision's)
    kind : 'blog' | 'video' | 'blog_revision' | 'video_revision';
    id : string;
    title : string;
    contributor_name : string;
    submitted_at : string;
}

export interface DashboardSummary {
    counts : { blogs : StatusCounts; videos : StatusCounts };
    attention : AttentionItem[];
    review? : { count : number; revision_count? : number; oldest : string | null; items : ReviewItem[] };
    applications? : { count : number; oldest : string | null };
}