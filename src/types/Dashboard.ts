export interface StatusCounts {
    total : number;
    draft : number;
    pending : number;
    published : number;
    rejected : number;
    archived : number;
}

export interface AttentionItem {
    kind : 'blog' | 'video';
    id : string;
    title : string;
    issue : 'rejected' | 'upload_failed' | 'draft';
    reason : string;
    updated_at : string;
}

export interface ReviewItem {
    kind : 'blog' | 'video';
    id : string;
    title : string;
    contributor_name : string;
    submitted_at : string;
}

export interface DashboardSummary {
    counts : { blogs : StatusCounts; videos : StatusCounts };
    attention : AttentionItem[];
    review? : { count : number; oldest : string | null; items : ReviewItem[] };
    applications? : { count : number; oldest : string | null };
}