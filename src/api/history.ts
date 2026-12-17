import api from "./axios";
import type { CommentTarget } from "../types/Comments";
import type { HistoryEntry } from "../types/History";
import type { PaginatedResponse } from "../types/PaginatedResponse";

const historyPath = ({ kind, id }:CommentTarget) =>
    kind === 'revision' ? `/revisions/${id}/history/` : `/${kind}s/${id}/history/`;

export async function getHistory(target:CommentTarget, page = 1) : Promise<PaginatedResponse<HistoryEntry>> {
    const response = await api.get<PaginatedResponse<HistoryEntry>>(historyPath(target), { params : { page } });
    return response.data;
}
