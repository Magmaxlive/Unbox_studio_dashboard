import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addComment, deleteComment, editComment, getComments } from "../../api/comments";
import type { CommentTarget } from "../../types/Comments";

export const commentKeys = {
    all : ['comments'] as const,
    list : (target:CommentTarget) => ['comments', target.kind, target.id] as const,
}

// polls while open, so a reply shows up without a reload
export function useComments(target:CommentTarget | null) {
    return useQuery({
        queryKey : target ? commentKeys.list(target) : ['comments', 'none'],
        queryFn : ()=>getComments(target!),
        enabled : Boolean(target),
        refetchInterval : 30_000,
    })
}

function useRefresh(target:CommentTarget) {
    const queryClient = useQueryClient();
    return () => Promise.all([
        queryClient.invalidateQueries({ queryKey : commentKeys.list(target) }),
        queryClient.invalidateQueries({ queryKey : ['history'] }),   // comments are in the history too
    ]);
}

export function useAddComment(target:CommentTarget) {
    const refresh = useRefresh(target);
    return useMutation({
        mutationFn : (data:{ body : string; internal : boolean }) => addComment(target, data),
        onSuccess : refresh,
    })
}

export function useEditComment(target:CommentTarget) {
    const refresh = useRefresh(target);
    return useMutation({
        mutationFn : ({ id, body }:{ id : string; body : string }) => editComment(id, body),
        onSuccess : refresh,
        // e.g. the 15 minutes ran out: show what the server has now
        onError : refresh,
    })
}

export function useDeleteComment(target:CommentTarget) {
    const refresh = useRefresh(target);
    return useMutation({
        mutationFn : (id:string) => deleteComment(id),
        onSuccess : refresh,
        onError : refresh,
    })
}
