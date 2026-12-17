import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { featureVideo, getFeatured, reorderFeatured, setFeaturedUntil, unfeatureVideo } from "../../api/featured";
import type { FeaturedState } from "../../types/Featured";
import { videoKeys } from "./videos";

export const featuredKeys = {
    all : ['featured'] as const,
}

export function useFeatured({ enabled = true }:{ enabled? : boolean } = {}) {
    return useQuery({
        queryKey : featuredKeys.all,
        queryFn : getFeatured,
        enabled,
    })
}

// the answer is the new state: use it as is, and refresh the video lists (badge)
function useFeaturedMutation<V>(mutationFn:(variables:V) => Promise<FeaturedState>) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess : (state) => {
            queryClient.setQueryData(featuredKeys.all, state);
            queryClient.invalidateQueries({ queryKey : videoKeys.lists() });
            queryClient.invalidateQueries({ queryKey : videoKeys.details() });
        },
        // e.g. the video was archived meanwhile: show what the server has now
        onError : () => queryClient.invalidateQueries({ queryKey : featuredKeys.all }),
    })
}

export const useFeatureVideo = () =>
    useFeaturedMutation(({ id, featuredUntil = null }:{ id : string; featuredUntil? : string | null }) => featureVideo(id, featuredUntil));

export const useSetFeaturedUntil = () =>
    useFeaturedMutation(({ id, featuredUntil }:{ id : string; featuredUntil : string | null }) => setFeaturedUntil(id, featuredUntil));

export const useUnfeatureVideo = () => useFeaturedMutation((id:string) => unfeatureVideo(id));

export function useReorderFeatured() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : (ids:string[]) => reorderFeatured(ids),
        // show the new order at once; go back to the server's on failure
        onMutate : async (ids) => {
            await queryClient.cancelQueries({ queryKey : featuredKeys.all });
            const previous = queryClient.getQueryData<FeaturedState>(featuredKeys.all);
            if (previous) {
                const byId = new Map(previous.featured.map((video)=>[video.id, video]));
                queryClient.setQueryData<FeaturedState>(featuredKeys.all, {
                    ...previous,
                    featured : ids.map((id)=>byId.get(id)).filter((video)=>video !== undefined),
                });
            }
            return { previous };
        },
        onSuccess : (state) => queryClient.setQueryData(featuredKeys.all, state),
        onError : (_error, _ids, context) => {
            if (context?.previous) queryClient.setQueryData(featuredKeys.all, context.previous);
        },
    })
}
