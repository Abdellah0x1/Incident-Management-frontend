import type { AccountState, TeamRole, UserSummary } from '@/features/users/types/user.types';

export interface TeamMember extends UserSummary {
  teamRole?: TeamRole;
  accountState?: AccountState;
}

export interface TeamResponse {
  id: number;
  name: string;
  description: string | null;
  members: TeamMember[];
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
