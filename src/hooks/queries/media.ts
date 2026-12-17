import { keepPreviousData,useMutation,useQueryClient,useQuery } from "@tanstack/react-query";
import { deleteMediaAsset,getMediaAssets,getMediaUsage,retriveMediaAsset, updateMediaAsset } from "../../api/media";
import { blogKeys } from "./blogs";
import { videoKeys } from "./videos";
import type { MediaFilter } from "../../types/Media";

export const mediaKeys = {
    all : ['media'] as const,

    lists : ()=>[...mediaKeys.all, 'list'] as const,
    list : (filters:MediaFilter) => [...mediaKeys.lists(),filters] as const,

    details : ()=>[...mediaKeys.all ,'detail'] as const,
    detail : (id:string) => [...mediaKeys.details(),id] as const,
    usage : (id:string) => [...mediaKeys.detail(id),'usage'] as const,
}

export function useMediaAssets(filters:MediaFilter={},options:{enabled?:boolean}={}){
    return useQuery({
        queryKey : mediaKeys.list(filters),
        queryFn : ()=> getMediaAssets(filters),
        placeholderData : keepPreviousData,
        enabled : options.enabled ?? true,
    })
}

export function useMediaAsset(id:string){
    return useQuery({
        queryKey : mediaKeys.detail(id),
        queryFn : ()=> retriveMediaAsset(id),
        enabled : !!id,
    })
}

export function useUpdateMediaAsset(){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn : ({id,alt_text}:{id:string,alt_text:string}) => updateMediaAsset(id,{alt_text}),
        onSuccess : (updated) => {
            queryClient.setQueryData(mediaKeys.detail(updated.id),updated);
            queryClient.invalidateQueries({queryKey : mediaKeys.lists()})
            
        }
    })
}

// where an image is used; fetched when the delete confirmation opens
export function useMediaUsage(id:string | null){
    return useQuery({
        queryKey : mediaKeys.usage(id ?? ''),
        queryFn : ()=> getMediaUsage(id ?? ''),
        enabled : Boolean(id),
        staleTime : 0,
    })
}

// Deleting an image clears it from every blog and video using it, so their
// lists and open details are refreshed too.
export function useDeleteMediaAsset(){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn : (id:string) => deleteMediaAsset(id),
        onSuccess : (_data,id) => {
            queryClient.removeQueries({ queryKey : mediaKeys.detail(id) });
            queryClient.invalidateQueries({ queryKey : mediaKeys.lists() });
            queryClient.invalidateQueries({ queryKey : blogKeys.all });
            queryClient.invalidateQueries({ queryKey : videoKeys.all });
            queryClient.invalidateQueries({ queryKey : ['review'] });
        },
    })
}
