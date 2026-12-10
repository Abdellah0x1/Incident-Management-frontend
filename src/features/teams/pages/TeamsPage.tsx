import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { RoleGuard } from '@/shared/components/RoleGuard';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { teamsApi } from '../api/teamsApi';
import type { TeamSummaryResponse } from '../types/team.types';
import { TeamFormDialog } from '../components/TeamFormDialog';
import { TeamMembersDialog } from '../components/TeamMembersDialog';

export function TeamsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamSummaryResponse | null>(null);
  const [membersTeamId, setMembersTeamId] = useState<number | null>(null);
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
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: () => {
      toast.error('Failed to delete team');
    },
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
        <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Team
          </Button>
        </RoleGuard>
      </div>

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
          action={
            <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                New Team
              </Button>
            </RoleGuard>
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Created</TableHead>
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
                      onClick={() => setMembersTeamId(team.id)}
                    >
                      <Users className="h-4 w-4" />
                      {team.memberCount} members
                    </Button>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(team.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(team)}
                          aria-label={`Edit ${team.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </RoleGuard>
                      <RoleGuard allowedRoles={['ADMIN']}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(team)}
                          aria-label={`Delete ${team.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </RoleGuard>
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

      <TeamFormDialog open={formOpen} onOpenChange={setFormOpen} team={editingTeam} />

      <TeamMembersDialog
        teamId={membersTeamId}
        open={membersTeamId !== null}
        onOpenChange={(open) => !open && setMembersTeamId(null)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete team "${deleteTarget?.name}"?`}
        description="This removes the team and unlinks its members."
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
