import axios from "axios";
import api from "./axios";
import type {
    BlogRevision, BlogRevisionPayload, Revision, RevisionAction, RevisionKind, VideoRevision, VideoRevisionPayload,
} from "../types/Revisions";

const base = (kind:RevisionKind, itemId:string) => `/${kind}s/${itemId}/revision/`;

// the item's open revision, or null when there is none
export async function getItemRevision(kind:'blog', itemId:string) : Promise<BlogRevision | null>;
export async function getItemRevision(kind:'video', itemId:string) : Promise<VideoRevision | null>;
export async function getItemRevision(kind:RevisionKind, itemId:string) : Promise<Revision | null>;
export async function getItemRevision(kind:RevisionKind, itemId:string) : Promise<Revision | null> {
    try {
        const response = await api.get<Revision>(base(kind, itemId));
        return response.data;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
    }
}

// any revision by id (the Review page's ?view=revision:<id>)
export async function getRevision(id:string) : Promise<Revision> {
    const response = await api.get<Revision>(`/revisions/${id}/`);
    return response.data;
}

// save changes: creates the revision on first save
export async function saveRevision(
    kind:RevisionKind, itemId:string, data:BlogRevisionPayload | VideoRevisionPayload,
) : Promise<Revision> {
    const response = await api.put<Revision>(base(kind, itemId), data);
    return response.data;
}

// submit | withdraw (author), approve | request_changes | reject (admin)
export async function revisionAction(
    kind:RevisionKind, itemId:string, action:RevisionAction, reason?:string,
) : Promise<Revision> {
    const response = await api.post<Revision>(`${base(kind, itemId)}${action.replace('_', '-')}/`, reason ? { reason } : {});
    return response.data;
}

// close it for good (author)
export async function discardRevision(kind:RevisionKind, itemId:string) : Promise<void> {
    await api.delete(base(kind, itemId));
}
