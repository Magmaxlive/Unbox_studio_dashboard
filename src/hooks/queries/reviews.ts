import type { Blog } from '../../types/Blogs'
import type { Video } from '../../types/Videos'
import type { Revision } from '../../types/Revisions'
import { keepPreviousData,useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { getReviewQueue, type ReviewApiItem, type ReviewQueueParams } from '../../api/reviews'

// 'revision': proposed changes to published or archived content
export type ReviewType = 'all' | 'blog' | 'video' | 'revision';

export type ReviewItem =
    | { kind : 'blog'; id : string; submittedAt : string; item : Blog }
    | { kind : 'video'; id : string; submittedAt : string; item : Video }
    | { kind : 'blog_revision' | 'video_revision'; id : string; submittedAt : string; item : Revision };

export const REVIEW_PAGE_SIZE = 12;

export const reviewKeys = {
    all : ['review'] as const,
    list : (params : ReviewQueueParams) => ['review',params] as const,
}
interface ReviewQueueOptions {
    type : ReviewType;
    search : string;
    categorySlug : string;
    page : number;
}

const toItem = (entry:ReviewApiItem) : ReviewItem =>
    ({ ...entry, id : entry.item.id, submittedAt : entry.item.submitted_at ?? entry.item.created_at } as ReviewItem);

// The review queue, oldest submission first, paged on the server for every tab.
// The counts (for the tabs) use the same search and category.
export function useReviewQueue({ type, search, categorySlug, page }:ReviewQueueOptions) {
    const params : ReviewQueueParams = {
        page,
        page_size : REVIEW_PAGE_SIZE,
        ...(type !== 'all' ? { type } : {}),
        ...(search ? {search} : {}),
        ...(categorySlug ? {category_slug : categorySlug} : {}),
    }

    const query = useQuery({
        queryKey : reviewKeys.list(params),
        queryFn : ()=> getReviewQueue(params),
        placeholderData : keepPreviousData,
        refetchInterval : (current) => (current.state.data?.results.length ? 30_000 : false),
        retry : (failureCount, error) =>
            !(isAxiosError(error) && error.response?.status === 404) && failureCount < 2,
    })

    const counts = query.data?.counts;

    return {
        items : (query.data?.results ?? []).map(toItem),
        counts : {
            all : counts?.total ?? 0,
            blog : counts?.blog ?? 0,
            video : counts?.video ?? 0,
            revision : counts?.revision ?? 0,
        } satisfies Record<ReviewType, number>,
        totalPages : Math.max(1, Math.ceil((query.data?.count ?? 0) / REVIEW_PAGE_SIZE)),
        isLoading : query.isLoading,
        isError : query.isError,
        error : query.error,
        isFetching : query.isFetching,
        refetch : () => { query.refetch(); },
    };
}

// everything waiting (the sidebar badge): new items and proposed changes
export function useReviewCount({ enabled = true }:{ enabled? : boolean } = {}) {
    const params : ReviewQueueParams = { page_size : 1 };
    const query = useQuery({
        queryKey : reviewKeys.list(params),
        queryFn : ()=> getReviewQueue(params),
        enabled,
        refetchInterval : (current) => (current.state.data?.counts.total ? 30_000 : false),
    })
    return query.data?.counts.total ?? 0;
}
