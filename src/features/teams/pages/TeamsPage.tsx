import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/shared/components/Pagination';
import { isAxiosError } from 'axios';
import { useAuth } from '@/features/auth/context/AuthContext';
import { hasMemberships, isPlatformAdmin } from '@/features/auth/permissions';
import { useRefreshAccess } from '@/features/auth/useRefreshAccess';
import { teamRoleLabels } from '@/features/users/types/user.types';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { teamsApi } from '../api/teamsApi';
import type { TeamSummaryResponse } from '../types/team.types';
import { TeamFormDialog } from '../components/TeamFormDialog';
import { TeamMembersDialog } from '../components/TeamMembersDialog';

export function TeamsPage() {
  const { user } = useAuth();
  const admin = isPlatformAdmin(user);
  const refreshAccess = useRefreshAccess();
  const roles = new Map(user?.memberships?.map((m) => [m.teamId, teamRoleLabels[m.teamRole]]));
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamSummaryResponse | null>(null);
  const [roster, setRoster] = useState<TeamSummaryResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamSummaryResponse | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['teams', page],
    queryFn: () => teamsApi.getAll({ page, size: 20 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => teamsApi.delete(id),
    onSuccess: () => {
      toast.success('Team deleted');
      setDeleteTarget(null);
      if (page > 0 && data?.content.length === 1) setPage(page - 1);
    },
    onError: (error, id) => {
      const code = isAxiosError(error) && error.response?.data?.code;
      const team = data?.content.find((item) => item.id === id)?.name ?? 'This team';
      if (code === 'TEAM_REFERENCED_BY_SERVICE') {
        toast.error(`${team} owns or supports a service. Reassign its services before deleting it.`);
      } else if (code === 'TEAM_HAS_MEMBERS') {
        toast.error(`Remove all members from ${team} before deleting it.`);
      } else {
        toast.error('Failed to delete team');
      }
    },
    onSettled: refreshAccess,
  });

  const openCreate = () => {
    setEditingTeam(null);
    setFormOpen(true);
  };

  const openEdit = (team: TeamSummaryResponse) => {
    setEditingTeam(team);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Teams</h1>
          <p className="text-sm text-muted-foreground">
            Manage on-call and incident response teams
          </p>
        </div>
        {admin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Team
          </Button>
        )}
      </div>

      {!hasMemberships(user) && (
        <p role="status" className="text-sm text-muted-foreground">
          Team management requires an API with team roles. You can still view members.
        </p>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load teams." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          title="No teams yet"
          description="Create a team to group responders."
          action={admin && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                New Team
              </Button>
          )}
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Your role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((team) => (
                <TableRow key={team.id}>
                  <TableCell className="font-semibold">{team.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {team.description || '—'}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Members of ${team.name}`}
                      onClick={() => setRoster(team)}
                    >
                      <Users className="h-4 w-4" />
                      {team.memberCount} members
                    </Button>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {roles.get(team.id) ?? 'No membership'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {admin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(team)}
                          aria-label={`Edit ${team.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {admin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(team)}
                          aria-label={`Delete ${team.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          onPageChange={setPage}
        />
      )}

      {admin && <TeamFormDialog open={formOpen} onOpenChange={setFormOpen} team={editingTeam} />}

      {roster && <TeamMembersDialog team={roster} onClose={() => setRoster(null)} />}

      <ConfirmDialog
        open={admin && deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete team "${deleteTarget?.name}"?`}
        description="Only empty teams without service assignments can be deleted."
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
