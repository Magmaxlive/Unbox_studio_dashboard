import api from "./axios";
import type { FeaturedState } from "../types/Featured";

// admins only; every call returns the new list and what the home page shows
export async function getFeatured() : Promise<FeaturedState> {
    return (await api.get<FeaturedState>('/videos/featured/')).data;
}

export async function featureVideo(id:string, featuredUntil:string | null = null) : Promise<FeaturedState> {
    return (await api.post<FeaturedState>(`/videos/${id}/feature/`, { featured_until : featuredUntil })).data;
}

export async function setFeaturedUntil(id:string, featuredUntil:string | null) : Promise<FeaturedState> {
    return (await api.patch<FeaturedState>(`/videos/${id}/feature/`, { featured_until : featuredUntil })).data;
}

export async function unfeatureVideo(id:string) : Promise<FeaturedState> {
    return (await api.delete<FeaturedState>(`/videos/${id}/feature/`)).data;
}

export async function reorderFeatured(ids:string[]) : Promise<FeaturedState> {
    return (await api.post<FeaturedState>('/videos/featured/reorder/', { ids })).data;
}
