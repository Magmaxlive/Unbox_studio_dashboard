import { useQuery } from '@tanstack/react-query'
import { getDashboardSummary } from '../../api/dashboard'

export const dashboardKeys = {
    summary : ['dashboard', 'summary'] as const,
};

// refreshed every minute while the dashboard is open
export function useDashboardSummary(){
    return useQuery({
        queryKey : dashboardKeys.summary,
        queryFn : getDashboardSummary,
        refetchInterval : 60_000,
    });
}