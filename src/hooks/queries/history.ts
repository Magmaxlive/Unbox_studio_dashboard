import { useQuery } from "@tanstack/react-query";
import { getHistory } from "../../api/history";
import type { CommentTarget } from "../../types/Comments";

// ['history'] is refreshed after anything that adds an entry (saves, status
// changes, revisions, comments)
export const historyKeys = {
    all : ['history'] as const,
    page : (target:CommentTarget, page:number) => ['history', target.kind, target.id, page] as const,
}

export function useHistory(target:CommentTarget, page:number) {
    return useQuery({
        queryKey : historyKeys.page(target, page),
        queryFn : ()=>getHistory(target, page),
    })
}
