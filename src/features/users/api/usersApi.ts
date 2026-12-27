import { http } from '@/shared/api/http';
import type { PageParams, PageResponse } from '@/shared/types/pagination';
import type {
  UpdateProfileRequest,
  CurrentUser,
  PlatformRole,
  UserResponse,
} from '../types/user.types';

export const usersApi = {
  getMe: () =>
    http.get<CurrentUser>('/api/users/me').then((r) => r.data),

  updateMe: (payload: UpdateProfileRequest) =>
    http.put<UserResponse>('/api/users/me', payload).then((r) => r.data),

  getAll: (params?: PageParams & { q?: string }, signal?: AbortSignal) =>
    http.get<PageResponse<UserResponse>>('/api/users', { params, signal }).then((r) => r.data),

  getById: (id: number) =>
    http.get<UserResponse>(`/api/users/${id}`).then((r) => r.data),

  updatePlatformRole: (id: number, platformRole: PlatformRole) =>
    http.patch<UserResponse>(`/api/users/${id}/platform-role`, { platformRole }).then((r) => r.data),
};
