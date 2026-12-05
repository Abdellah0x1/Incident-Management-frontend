import { http } from '@/shared/api/http';
import type { MessageResponse } from '@/shared/types/pagination';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth.types';

export const authApi = {
  login: (payload: LoginRequest) =>
    http.post<AuthResponse>('/api/auth/login', payload).then((r) => r.data),

  signup: (payload: RegisterRequest) =>
    http.post<AuthResponse>('/api/auth/signup', payload).then((r) => r.data),

  logout: () =>
    http.post<MessageResponse>('/api/auth/logout').then((r) => r.data),
};
