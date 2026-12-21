import type { Role } from '@/features/auth/types/auth.types';

export type PlatformRole = 'ADMIN' | 'USER';
export type AccountState = 'ACTIVE' | 'INACTIVE';
export type TeamRole = 'OBSERVER' | 'RESPONDER' | 'TEAM_LEAD';

export const teamRoleLabels: Record<TeamRole, string> = {
  OBSERVER: 'Observer',
  RESPONDER: 'Responder',
  TEAM_LEAD: 'Team lead',
};

export interface Membership {
  teamId: number;
  teamName: string;
  teamRole: TeamRole;
}

export interface CurrentUser extends UserResponse {
  memberships?: Membership[];
}

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  role: Role;
  platformRole?: PlatformRole;
  accountState?: AccountState;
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
