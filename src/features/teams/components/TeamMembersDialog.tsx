import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { UserMinus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/context/AuthContext';
import { canEditMember, canManageTeam, isPlatformAdmin } from '@/features/auth/permissions';
import { useRefreshAccess } from '@/features/auth/useRefreshAccess';
import { usersApi } from '@/features/users/api/usersApi';
import { teamRoleLabels, type TeamRole } from '@/features/users/types/user.types';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Pagination } from '@/shared/components/Pagination';
import { teamsApi } from '../api/teamsApi';
import type { TeamMember, TeamSummaryResponse } from '../types/team.types';

const pageSize = 6;

interface Props {
  team: TeamSummaryResponse;
  onClose: () => void;
}

export function TeamMembersDialog({ team, onClose }: Props) {
  const { user, refreshUser } = useAuth();
  const refreshAccess = useRefreshAccess();
  const admin = isPlatformAdmin(user);
  const manager = canManageTeam(user, team.id);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [role, setRole] = useState<TeamRole>('OBSERVER');
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [q, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const roster = useQuery({
    queryKey: ['teams', team.id, 'roster', user?.id, q, page],
    queryFn: () => teamsApi.roster(team.id, { page, size: pageSize, q }),
    enabled: manager && !adding,
    retry: false,
    staleTime: 0,
  });

  // The directory does not include memberships. Exclude existing members across every roster page.
  const details = useQuery({
    queryKey: ['teams', team.id, 'details'],
    queryFn: () => teamsApi.getById(team.id),
    enabled: !manager || adding,
    staleTime: 0,
  });
  const directory = useQuery({
    queryKey: ['users', 'candidates', q, page],
    queryFn: () => usersApi.getAll({ page, size: pageSize, q }),
    enabled: manager && adding,
  });
  const forbidden = isAxiosError(roster.error) && roster.error.response?.status === 403;
  useEffect(() => {
    if (manager && forbidden) void refreshUser();
  }, [manager, forbidden, refreshUser]);

  function switchView(next: boolean) {
    setAdding(next);
    setPage(0);
    setQuery('');
    setSearch('');
    setRole('OBSERVER');
  }

  const change = useMutation({
    mutationFn: async ({ id, next }: { id: number; next?: TeamRole }) => {
      if (next) await teamsApi.setMember(team.id, id, next);
      else await teamsApi.removeMember(team.id, id);
    },
    onSuccess: (_, { next }) => {
      toast.success(next ? 'Membership saved' : 'Member removed');
      if (adding) switchView(false);
      else if (!next && page > 0 && roster.data?.content.length === 1) setPage(page - 1);
    },
    onError: (error) => {
      const status = isAxiosError(error) && error.response?.status;
      toast.error(status === 403 ? 'You no longer have permission for this change.'
        : status === 409 ? 'Inactive users cannot receive team roles.' : 'Could not update membership.');
    },
    onSettled: refreshAccess,
  });

  const roles: TeamRole[] = admin ? ['OBSERVER', 'RESPONDER', 'TEAM_LEAD'] : ['OBSERVER', 'RESPONDER'];
  const options = roles.map((value) => <option key={value} value={value}>{teamRoleLabels[value]}</option>);
  const members = manager ? roster.data?.content : details.data?.members;
  const existing = new Set(details.data?.members.map((m) => m.id));
  const candidates = directory.data?.content ?? [];
  const result = adding ? directory.data : roster.data;
  const loading = manager ? (adding ? directory.isLoading || details.isLoading : roster.isLoading) : details.isLoading;
  const failed = manager ? (adding ? directory.isError || details.isError : roster.isError) : details.isError;
  const busy = change.isPending || q !== search.trim();

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{team.name}</DialogTitle>
          <DialogDescription>
            {manager ? 'Manage membership for this team.' : 'Team members and their roles.'}
          </DialogDescription>
        </DialogHeader>
        {manager && !forbidden && (
          <>
            <div className="flex gap-2">
              <Input aria-label={adding ? 'Search users' : 'Search members'} value={search}
                placeholder={adding ? 'Find a user by name or email' : 'Search members'}
                onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
              <Button variant="outline" disabled={change.isPending} onClick={() => switchView(!adding)}>
                {adding ? 'Back to members' : <><UserPlus className="size-4" /> Add member</>}
              </Button>
            </div>
            {adding && (
              <label className="flex items-center gap-3 text-sm font-medium">
                Role for new member
                <select className="rounded-md border bg-background p-2 text-sm" value={role}
                  onChange={(e) => setRole(e.target.value as TeamRole)}>{options}</select>
              </label>
            )}
          </>
        )}
        {loading ? <p role="status">Loading…</p> : failed ? (
          <p role="alert">Could not load members. Close and reopen to refresh your access.</p>
        ) : manager && adding ? (
          <ul className="divide-y">
            {candidates.length === 0 && <li className="text-sm text-muted-foreground">No users found.</li>}
            {candidates.map((candidate) => {
              const label = candidate.id === user?.id ? 'You' : existing.has(candidate.id) ? 'Member' : 'Add';
              return (
                <li key={candidate.id} className="flex items-center justify-between gap-2 py-2">
                  <Person member={candidate} />
                  <Button size="sm" variant="outline" aria-label={`${label} ${candidate.username}`}
                    disabled={label !== 'Add' || busy || details.isFetching || candidate.accountState !== 'ACTIVE'}
                    onClick={() => change.mutate({ id: candidate.id, next: role })}>{label}</Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="divide-y">
            {!members?.length && <li className="text-sm text-muted-foreground">No members found.</li>}
            {members?.map((m) => {
              const editable = m.teamRole && canEditMember(user, team.id, m.id, m.teamRole);
              return (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <Person member={m} />
                  <div className="flex items-center gap-2">
                    {editable && m.accountState === 'ACTIVE' ? (
                      <select aria-label={`Team role for ${m.username}`} value={m.teamRole}
                        className="rounded-md border bg-background p-2" disabled={busy}
                        onChange={(e) => change.mutate({ id: m.id, next: e.target.value as TeamRole })}>
                        {options}
                      </select>
                    ) : m.teamRole && teamRoleLabels[m.teamRole]}
                    {editable && (
                      <Button variant="ghost" size="icon" aria-label={`Remove ${m.username}`}
                        disabled={busy} onClick={() => setRemoving(m)}><UserMinus className="size-4" /></Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {manager && result && <Pagination {...result} onPageChange={setPage} />}
        <ConfirmDialog open={manager && !!removing} onOpenChange={(open) => !open && setRemoving(null)}
          title={`Remove ${removing?.username} from ${team.name}?`} confirmLabel="Remove"
          description="This removes their role on this team. Their other memberships stay in place."
          onConfirm={() => removing && change.mutate({ id: removing.id })} />
      </DialogContent>
    </Dialog>
  );
}

function Person({ member }: { member: TeamMember }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium">{member.username}{member.accountState === 'INACTIVE' && ' · Inactive'}</p>
      <p className="truncate text-xs text-muted-foreground">{member.email}</p>
    </div>
  );
}
