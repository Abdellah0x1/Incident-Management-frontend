import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/shared/components/Pagination';
import { isPlatformAdmin } from '@/features/auth/permissions';
import { useTeamDirectory } from '@/features/teams/api/useTeamDirectory';
import { useRefreshAccess } from '@/features/auth/useRefreshAccess';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { useAuth } from '@/features/auth/context/AuthContext';
import { servicesApi } from '../api/servicesApi';
import type { ServiceResponse, ServiceStatus } from '../types/service.types';
import { ServiceFormDialog, type ServiceForm } from '../components/ServiceFormDialog';

const STATUS_BADGE_CLASSES: Record<ServiceStatus, string> = {
  OPERATIONAL: 'bg-emerald-100 text-emerald-800',
  DEGRADED: 'bg-amber-100 text-amber-800',
  DOWN: 'bg-red-100 text-red-800',
};

export function ServicesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [form, setForm] = useState<ServiceForm | null>(null);
  const [onlyUnmapped, setOnlyUnmapped] = useState(false);
  const admin = isPlatformAdmin(user);
  const refreshAccess = useRefreshAccess();
  const directory = useTeamDirectory(!!user?.platformRole);
  const teamName = (id: number) => directory.data?.get(id) ?? `Team #${id}`;
  const [deleteTarget, setDeleteTarget] = useState<ServiceResponse | null>(null);

  const canManage = user && (user.role === 'INCIDENT_MANAGER' || user.role === 'ADMIN');

  const catalog = useQuery({
    queryKey: ['services', 'catalog', page],
    queryFn: () => servicesApi.getAll({ page, size: 20 }),
    enabled: !admin || !onlyUnmapped,
  });
  // Probe the admin report even for an empty catalog. PR 05 already had platform roles.
  const reportPage = onlyUnmapped ? page : 0;
  const report = useQuery({
    queryKey: ['services', 'unmapped', user?.id, reportPage],
    queryFn: () => servicesApi.unmapped({ page: reportPage, size: 20 }),
    enabled: admin,
    retry: false,
    staleTime: 0,
  });
  const filtered = admin && onlyUnmapped;
  const { data, isLoading, isError, refetch } = filtered ? report : catalog;
  const hasOwnership = admin && report.isSuccess && Array.isArray(report.data.content)
    && report.data.content.every((s) => Array.isArray(s.supportingTeamIds))
    && !!data?.content.every((s) => Array.isArray(s.supportingTeamIds));
  const canAssign = hasOwnership && !!directory.data?.size;

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ServiceStatus }) =>
      servicesApi.updateStatus(id, status),
    onSuccess: (updated) => {
      toast.success(`${updated.title} marked as ${updated.status}`);
      void queryClient.invalidateQueries({ queryKey: ['services'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: () => {
      toast.error('Failed to update service status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => servicesApi.delete(id),
    onSuccess: () => {
      toast.success('Service deleted');
      setDeleteTarget(null);
      if (page && data?.content.length === 1) setPage(page - 1);
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: () => toast.error('Failed to delete service'),
    onSettled: refreshAccess,
  });

  function changeFilter(next: boolean) {
    setPage(0);
    setOnlyUnmapped(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Services</h1>
          <p className="text-sm text-muted-foreground">
            Monitor and manage service operational status
          </p>
        </div>
        {admin && (
          <Button disabled={!canAssign} onClick={() => setForm({ mode: 'create' })}>
            <Plus className="h-4 w-4" /> New service
          </Button>
        )}
      </div>

      {admin && (hasOwnership || filtered) && (
        <div className="flex gap-2">
          <Button size="sm" variant={filtered ? 'outline' : 'default'} aria-pressed={!filtered}
            onClick={() => changeFilter(false)}>All services</Button>
          <Button size="sm" variant={filtered ? 'default' : 'outline'} aria-pressed={filtered}
            onClick={() => changeFilter(true)}>Unmapped ({report.data?.totalElements ?? 0})</Button>
        </div>
      )}
      {admin && !report.isLoading && !isLoading && !hasOwnership && (
        <p role="status" className="text-sm text-muted-foreground">
          Ownership controls are unavailable. Check API compatibility and admin access.
        </p>
      )}
      {admin && hasOwnership && directory.data?.size === 0 && (
        <p className="text-sm text-muted-foreground">Create a team before assigning service ownership.</p>
      )}
      {directory.isError && <ErrorState message="Failed to load team names." onRetry={() => void directory.refetch()} />}

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load services." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState title={filtered ? 'All services have an owner' : 'No services registered'} />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Supporting teams</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((service) => (
                <TableRow key={service.id}>
                  <TableCell className="font-semibold">{service.title}</TableCell>
                  <TableCell className="text-muted-foreground">{service.description}</TableCell>
                  <TableCell>
                    {canManage ? (
                      <Select
                        value={service.status}
                        disabled={statusMutation.isPending}
                        onValueChange={(v) =>
                          statusMutation.mutate({
                            id: service.id,
                            status: v as ServiceStatus,
                          })
                        }
                      >
                        <SelectTrigger aria-label={`Status of ${service.title}`} className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="OPERATIONAL">OPERATIONAL</SelectItem>
                          <SelectItem value="DEGRADED">DEGRADED</SelectItem>
                          <SelectItem value="DOWN">DOWN</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge
                        variant="secondary"
                        className={STATUS_BADGE_CLASSES[service.status]}
                      >
                        {service.status}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {service.ownerTeamId ? teamName(service.ownerTeamId)
                      : Array.isArray(service.supportingTeamIds) ? <Badge variant="outline">Unmapped</Badge> : '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {service.supportingTeamIds?.map(teamName).join(', ') || '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {hasOwnership && (
                        <Button variant="outline" size="sm" disabled={!canAssign}
                          aria-label={`Manage ownership for ${service.title}`}
                          onClick={() => setForm({ mode: 'ownership', service })}>
                          Ownership
                        </Button>
                      )}
                      {canManage && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setForm({ mode: 'details', service })}
                          aria-label={`Edit ${service.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {hasOwnership && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(service)}
                          aria-label={`Delete ${service.title}`}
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

      {form && (form.mode === 'details' ? canManage : canAssign) && (
        <ServiceFormDialog form={form} teams={directory.data ?? new Map()} onClose={(saved) => {
          setForm(null);
          if (saved && form.mode === 'ownership' && filtered && page && data?.content.length === 1) setPage(page - 1);
        }} />
      )}

      <ConfirmDialog
        open={hasOwnership && deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete service "${deleteTarget?.title}"?`}
        description="This permanently removes the service."
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
