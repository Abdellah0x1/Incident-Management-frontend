import type { CurrentUser } from '@/features/users/types/user.types';

export function hasMemberships(user: CurrentUser | null) {
  return (user?.platformRole === 'ADMIN' || user?.platformRole === 'USER')
    && Array.isArray(user.memberships);
}

export function isPlatformAdmin(user: CurrentUser | null) {
  return hasMemberships(user) && user?.platformRole === 'ADMIN';
}

export function canManageTeam(user: CurrentUser | null, teamId: number) {
  return isPlatformAdmin(user) || (hasMemberships(user) && !!user?.memberships?.some(
    (m) => m.teamId === teamId && m.teamRole === 'TEAM_LEAD',
  ));
}

export function canEditMember(user: CurrentUser | null, teamId: number, userId: number, role: string) {
  return user?.id !== userId && canManageTeam(user, teamId)
    && (isPlatformAdmin(user) || role === 'OBSERVER' || role === 'RESPONDER');
}

export function canViewAudit(user: CurrentUser | null) {
  return isPlatformAdmin(user) || (hasMemberships(user) && !!user?.memberships?.some(
    (m) => m.teamRole === 'RESPONDER' || m.teamRole === 'TEAM_LEAD',
  ));
}
