import { http } from '@/shared/api/http';
import type { DashboardStatsResponse } from '../types/dashboard.types';

export const dashboardApi = {
  getStats: () =>
    http.get<DashboardStatsResponse>('/api/dashboard/stats').then((r) => r.data),
};
