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
import { RoleGuard } from '@/shared/components/RoleGuard';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { useAuth } from '@/features/auth/context/AuthContext';
import { servicesApi } from '../api/servicesApi';
import type { ServiceResponse, ServiceStatus } from '../types/service.types';
import { ServiceFormDialog } from '../components/ServiceFormDialog';

const STATUS_BADGE_CLASSES: Record<ServiceStatus, string> = {
  OPERATIONAL: 'bg-emerald-100 text-emerald-800',
  DEGRADED: 'bg-amber-100 text-amber-800',
  DOWN: 'bg-red-100 text-red-800',
};

export function ServicesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceResponse | null>(null);

  const canManage = user && (user.role === 'INCIDENT_MANAGER' || user.role === 'ADMIN');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['services', page],
    queryFn: () => servicesApi.getAll({ page, size: 20 }),
  });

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
      void queryClient.invalidateQueries({ queryKey: ['services'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: () => {
      toast.error('Failed to delete service');
    },
  });

  const openCreate = () => {
    setEditingService(null);
    setFormOpen(true);
  };

  const openEdit = (service: ServiceResponse) => {
    setEditingService(service);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Services</h1>
          <p className="text-sm text-muted-foreground">
            Monitor and manage service operational status
          </p>
        </div>
        <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Service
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
        <ErrorState message="Failed to load services." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          title="No services registered"
          description="Add services to track incidents and uptime."
          action={
            <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                New Service
              </Button>
            </RoleGuard>
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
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
                        <SelectTrigger className="w-40">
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
                    {new Date(service.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(service)}
                          aria-label={`Edit ${service.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </RoleGuard>
                      <RoleGuard allowedRoles={['ADMIN']}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(service)}
                          aria-label={`Delete ${service.title}`}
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

      <ServiceFormDialog open={formOpen} onOpenChange={setFormOpen} service={editingService} />

      <ConfirmDialog
        open={deleteTarget !== null}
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
