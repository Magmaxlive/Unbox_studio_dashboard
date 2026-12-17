import api from "./axios";
import type { CommentTarget, ReviewComment } from "../types/Comments";

const listPath = ({ kind, id }:CommentTarget) =>
    kind === 'revision' ? `/revisions/${id}/comments/` : `/${kind}s/${id}/comments/`;

// oldest first (newest last); authors never get internal notes
export async function getComments(target:CommentTarget) : Promise<ReviewComment[]> {
    const response = await api.get<ReviewComment[]>(listPath(target));
    return response.data;
}

export async function addComment(target:CommentTarget, data:{ body : string; internal : boolean }) : Promise<ReviewComment> {
    const response = await api.post<ReviewComment>(listPath(target), data);
    return response.data;
}

export async function editComment(id:string, body:string) : Promise<ReviewComment> {
    const response = await api.patch<ReviewComment>(`/comments/${id}/`, { body });
    return response.data;
}

export async function deleteComment(id:string) : Promise<void> {
    await api.delete(`/comments/${id}/`);
}
