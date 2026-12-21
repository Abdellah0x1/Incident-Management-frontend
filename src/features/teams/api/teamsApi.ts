import type { TeamRole } from '@/features/users/types/user.types';
import { http } from '@/shared/api/http';
import type { PageParams, PageResponse } from '@/shared/types/pagination';
import type {
  CreateTeamRequest,
  TeamResponse,
  TeamMember,
  TeamSummaryResponse,
  UpdateTeamRequest,
} from '../types/team.types';

export const teamsApi = {
  getAll: (params?: PageParams) =>
    http.get<PageResponse<TeamSummaryResponse>>('/api/teams', { params }).then((r) => r.data),

  getById: (id: number) =>
    http.get<TeamResponse>(`/api/teams/${id}`).then((r) => r.data),

  create: (payload: CreateTeamRequest) =>
    http.post<TeamResponse>('/api/teams', payload).then((r) => r.data),

  update: (id: number, payload: UpdateTeamRequest) =>
    http.put<TeamResponse>(`/api/teams/${id}`, payload).then((r) => r.data),

  delete: (id: number) =>
    http.delete<void>(`/api/teams/${id}`).then((r) => r.data),

  roster: (teamId: number, params: PageParams & { q: string }) =>
    http.get<PageResponse<TeamMember>>(`/api/teams/${teamId}/members`, { params }).then((r) => r.data),

  setMember: (teamId: number, userId: number, teamRole: TeamRole) =>
    http.put(`/api/teams/${teamId}/members/${userId}`, { teamRole }),

  removeMember: (teamId: number, userId: number) =>
    http.delete<TeamResponse>(`/api/teams/${teamId}/members/${userId}`).then((r) => r.data),
};
