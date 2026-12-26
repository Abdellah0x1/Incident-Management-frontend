import { http } from '@/shared/api/http';
import type { PageParams, PageResponse } from '@/shared/types/pagination';
import type {
  CreateServiceRequest,
  ServiceResponse,
  ServiceOwnership,
  ServiceStatus,
  UpdateServiceRequest,
} from '../types/service.types';

export const servicesApi = {
  getAll: (params?: PageParams, signal?: AbortSignal) =>
    http.get<PageResponse<ServiceResponse>>('/api/services', { params, signal }).then((r) => r.data),

  unmapped: (params: PageParams) =>
    http.get<PageResponse<ServiceResponse>>('/api/services/unmapped', { params }).then((r) => r.data),

  setOwnership: (id: number, payload: ServiceOwnership) =>
    http.put<ServiceResponse>(`/api/services/${id}/ownership`, payload).then((r) => r.data),

  getById: (id: number) =>
    http.get<ServiceResponse>(`/api/services/${id}`).then((r) => r.data),

  create: (payload: CreateServiceRequest) =>
    http.post<ServiceResponse>('/api/services', payload).then((r) => r.data),

  update: (id: number, payload: UpdateServiceRequest) =>
    http.put<ServiceResponse>(`/api/services/${id}`, payload).then((r) => r.data),

  updateStatus: (id: number, status: ServiceStatus) =>
    http.patch<ServiceResponse>(`/api/services/${id}/status`, { status }).then((r) => r.data),

  delete: (id: number) =>
    http.delete<void>(`/api/services/${id}`).then((r) => r.data),
};
