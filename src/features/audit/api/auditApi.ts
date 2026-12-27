import { http } from '@/shared/api/http';
import type { PageParams, PageResponse } from '@/shared/types/pagination';
import type { ActivityLogDTO } from '../types/audit.types';

export const auditApi = {
  getAll: (params?: PageParams, signal?: AbortSignal) =>
    http.get<PageResponse<ActivityLogDTO>>('/api/audit', { params, signal }).then((r) => r.data),

  getByIncident: (incidentId: number, params?: PageParams, signal?: AbortSignal) =>
    http
      .get<PageResponse<ActivityLogDTO>>(`/api/audit/incidents/${incidentId}`, { params, signal })
      .then((r) => r.data),
};
