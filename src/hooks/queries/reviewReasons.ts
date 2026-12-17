import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createReviewReason, deleteReviewReason, getReviewReasons, reorderReviewReasons, updateReviewReason,
} from "../../api/reviewReasons";
import type { ReviewReasonPayload, ReviewReasonTemplate } from "../../types/ReviewReasons";

export const reviewReasonKeys = {
    all : ['review-reasons'] as const,
    list : (activeOnly:boolean) => ['review-reasons', { activeOnly }] as const,
}

// admins only (the API refuses others)
export function useReviewReasons({ activeOnly = false, enabled = true }:{ activeOnly? : boolean; enabled? : boolean } = {}) {
    return useQuery({
        queryKey : reviewReasonKeys.list(activeOnly),
        queryFn : ()=>getReviewReasons(activeOnly),
        enabled,
        staleTime : 60_000,
    })
}

function useInvalidateReasons() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey : reviewReasonKeys.all });
}

export function useCreateReviewReason() {
    const invalidate = useInvalidateReasons();
    return useMutation({
        mutationFn : (data:ReviewReasonPayload) => createReviewReason(data),
        onSuccess : invalidate,
    })
}

export function useUpdateReviewReason() {
    const invalidate = useInvalidateReasons();
    return useMutation({
        mutationFn : ({ id, data }:{ id : string; data : Partial<ReviewReasonPayload> & { is_active? : boolean } }) =>
            updateReviewReason(id, data),
        onSuccess : invalidate,
    })
}

export function useDeleteReviewReason() {
    const invalidate = useInvalidateReasons();
    return useMutation({
        mutationFn : (id:string) => deleteReviewReason(id),
        onSuccess : invalidate,
    })
}

// shows the new order at once; goes back to the server's on failure
export function useReorderReviewReasons() {
    const queryClient = useQueryClient();
    const key = reviewReasonKeys.list(false);
    return useMutation({
        mutationFn : (ids:string[]) => reorderReviewReasons(ids),
        onMutate : async (ids) => {
            await queryClient.cancelQueries({ queryKey : key });
            const previous = queryClient.getQueryData<ReviewReasonTemplate[]>(key);
            if (previous) {
                const byId = new Map(previous.map((template)=>[template.id, template]));
                queryClient.setQueryData(key, ids.map((id)=>byId.get(id)).filter(Boolean));
            }
            return { previous };
        },
        onError : (_error, _ids, context) => {
            if (context?.previous) queryClient.setQueryData(key, context.previous);
        },
        onSettled : () => queryClient.invalidateQueries({ queryKey : reviewReasonKeys.all }),
    })
}
