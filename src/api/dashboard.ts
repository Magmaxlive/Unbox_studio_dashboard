import type { DashboardSummary } from "../types/Dashboard";
import api from "./axios";

export async function getDashboardSummary() : Promise<DashboardSummary> {
    const response = await api.get<DashboardSummary>('/dashboard/summary/');
    return response.data;
}