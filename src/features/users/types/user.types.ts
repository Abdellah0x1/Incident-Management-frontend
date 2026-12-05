import type { Role } from '@/features/auth/types/auth.types';

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface UserSummary {
  id: number;
  username: string;
  email: string;
}

export interface UpdateProfileRequest {
  username: string;
}

export interface UpdateUserRoleRequest {
  role: Role;
}
