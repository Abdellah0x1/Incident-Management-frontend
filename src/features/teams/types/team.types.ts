import type { UserSummary } from '@/features/users/types/user.types';

export interface TeamResponse {
  id: number;
  name: string;
  description: string | null;
  members: UserSummary[];
  createdAt: string;
}

export interface TeamSummaryResponse {
  id: number;
  name: string;
  description: string | null;
  memberCount: number;
  createdAt: string;
}

export interface CreateTeamRequest {
  name: string;
  description?: string;
}

export interface UpdateTeamRequest {
  name?: string;
  description?: string;
}
