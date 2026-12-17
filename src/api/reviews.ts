import api from "./axios";
import type { PaginatedResponse } from "../types/PaginatedResponse";
import type { Blog } from "../types/Blogs";
import type { Video } from "../types/Videos";
import type { Revision } from "../types/Revisions";

// a pending blog or video, or pending changes to a published or archived one
export type ReviewApiItem =
    | { kind : 'blog'; item : Blog }
    | { kind : 'video'; item : Video }
    | { kind : 'blog_revision' | 'video_revision'; item : Revision };

export type ReviewQueueType = 'blog' | 'video' | 'revision';

export interface ReviewQueueParams {
    type? : ReviewQueueType;
    page? : number;
    page_size ? : number;
    search ? : string;
    category_slug ? : string;
}

// how many of each are waiting, for the same search and category
export interface ReviewCounts {
    blog : number;
    video : number;
    revision : number;
    total : number;
}

export interface ReviewQueueResponse extends PaginatedResponse<ReviewApiItem> {
    counts : ReviewCounts;
}

export async function getReviewQueue(params:ReviewQueueParams) : Promise<ReviewQueueResponse> {
    const response = await api.get<ReviewQueueResponse>('/reviews/',{params})
    return response.data;
}
