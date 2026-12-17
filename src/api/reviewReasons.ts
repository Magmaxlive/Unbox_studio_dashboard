import api from "./axios";
import type { ReviewReasonPayload, ReviewReasonTemplate } from "../types/ReviewReasons";

const BASE = '/reviews/reasons/';

// all, in order (activeOnly: for the pickers)
export async function getReviewReasons(activeOnly = false) : Promise<ReviewReasonTemplate[]> {
    const response = await api.get<ReviewReasonTemplate[]>(BASE, { params : activeOnly ? { active : 'true' } : {} });
    return response.data;
}

export async function createReviewReason(data:ReviewReasonPayload) : Promise<ReviewReasonTemplate> {
    const response = await api.post<ReviewReasonTemplate>(BASE, data);
    return response.data;
}

export async function updateReviewReason(
    id:string, data:Partial<ReviewReasonPayload> & { is_active? : boolean },
) : Promise<ReviewReasonTemplate> {
    const response = await api.patch<ReviewReasonTemplate>(`${BASE}${id}/`, data);
    return response.data;
}

export async function deleteReviewReason(id:string) : Promise<void> {
    await api.delete(`${BASE}${id}/`);
}

// every id, in the new order
export async function reorderReviewReasons(ids:string[]) : Promise<ReviewReasonTemplate[]> {
    const response = await api.post<ReviewReasonTemplate[]>(`${BASE}reorder/`, { ids });
    return response.data;
}
