import { http } from '@/shared/api/http';
import type { PageParams, PageResponse } from '@/shared/types/pagination';
import type {
  UpdateProfileRequest,
  UpdateUserRoleRequest,
  UserResponse,
} from '../types/user.types';

export const usersApi = {
  getMe: () =>
    http.get<UserResponse>('/api/users/me').then((r) => r.data),

  updateMe: (payload: UpdateProfileRequest) =>
    http.put<UserResponse>('/api/users/me', payload).then((r) => r.data),

  getAll: (params?: PageParams) =>
    http.get<PageResponse<UserResponse>>('/api/users', { params }).then((r) => r.data),

  getById: (id: number) =>
    http.get<UserResponse>(`/api/users/${id}`).then((r) => r.data),

  updateRole: (id: number, payload: UpdateUserRoleRequest) =>
    http.patch<UserResponse>(`/api/users/${id}/role`, payload).then((r) => r.data),

  delete: (id: number) =>
    http.delete<void>(`/api/users/${id}`).then((r) => r.data),
};
