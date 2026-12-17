import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
    discardRevision, getItemRevision, getRevision, revisionAction, saveRevision,
} from "../../api/revisions";
import type {
    BlogRevisionPayload, Revision, RevisionAction, RevisionKind, VideoRevisionPayload,
} from "../../types/Revisions";
import { blogKeys } from "./blogs";
import { videoKeys } from "./videos";

export const revisionKeys = {
    all : ['revisions'] as const,
    // the open revision of one item (null when there is none)
    item : (kind:RevisionKind, itemId:string) => ['revisions', 'item', kind, itemId] as const,
    // one revision by id (the Review page)
    detail : (id:string) => ['revisions', 'detail', id] as const,
}

// still moving: in review (an admin may act), or a new file processing
const isMoving = (revision:Revision | null | undefined) =>
    Boolean(revision) && (
        revision?.status === 'pending'
        || revision?.media?.status === 'processing'
        || revision?.media?.status === 'uploading'
    );

// The item's open revision. Polls while it's in review or its file is processing.
export function useItemRevision(kind:RevisionKind, itemId:string, { enabled = true }:{ enabled? : boolean } = {}) {
    return useQuery({
        queryKey : revisionKeys.item(kind, itemId),
        queryFn : ()=>getItemRevision(kind, itemId),
        enabled : enabled && Boolean(itemId),
        refetchInterval : (query)=>(isMoving(query.state.data) ? 15_000 : false),
    })
}

export function useRevision(id:string) {
    return useQuery({
        queryKey : revisionKeys.detail(id),
        queryFn : ()=>getRevision(id),
        enabled : Boolean(id),
        refetchInterval : (query)=>(query.state.data?.media?.status === 'processing' ? 15_000 : false),
    })
}

// Everything that shows a revision: the item (open_revision), the lists (badge),
// the Review queue and the item's activity.
function refreshAround(queryClient:QueryClient, kind:RevisionKind, itemId:string, revision?:Revision | null) {
    if (revision !== undefined) {
        // the open one, or none once it's closed (approved / discarded)
        const open = revision && ['draft', 'pending', 'changes_requested'].includes(revision.status) ? revision : null;
        queryClient.setQueryData(revisionKeys.item(kind, itemId), open);
        if (revision) queryClient.setQueryData(revisionKeys.detail(revision.id), revision);
    } else {
        queryClient.invalidateQueries({ queryKey : revisionKeys.item(kind, itemId) });
    }

    const keys = kind === 'blog' ? blogKeys : videoKeys;
    queryClient.invalidateQueries({ queryKey : keys.detail(itemId) });   // and its activity
    queryClient.invalidateQueries({ queryKey : keys.lists() });
    queryClient.invalidateQueries({ queryKey : ['review'] });
    queryClient.invalidateQueries({ queryKey : ['dashboard'] });
    queryClient.invalidateQueries({ queryKey : ['history'] });
}

export function useSaveRevision(kind:RevisionKind) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : ({itemId, data}:{ itemId : string; data : BlogRevisionPayload | VideoRevisionPayload }) =>
            saveRevision(kind, itemId, data),
        onSuccess : (revision, { itemId })=>refreshAround(queryClient, kind, itemId, revision),
    })
}

export function useRevisionAction(kind:RevisionKind) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : ({itemId, action, reason}:{ itemId : string; action : RevisionAction; reason? : string }) =>
            revisionAction(kind, itemId, action, reason),
        onSuccess : (revision, { itemId })=>refreshAround(queryClient, kind, itemId, revision),
        // e.g. already approved elsewhere: show what's there now
        onError : (_error, { itemId })=>refreshAround(queryClient, kind, itemId),
    })
}

export function useDiscardRevision(kind:RevisionKind) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : (itemId:string) => discardRevision(kind, itemId),
        onSuccess : (_data, itemId)=>refreshAround(queryClient, kind, itemId, null),
        onError : (_error, itemId)=>refreshAround(queryClient, kind, itemId),
    })
}
