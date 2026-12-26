import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { SeverityBadge } from '@/shared/components/SeverityBadge';
import { RoleGuard } from '@/shared/components/RoleGuard';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { ErrorState } from '@/shared/components/ErrorState';
import { useAuth } from '@/features/auth/context/AuthContext';
import { slaApi } from '@/features/sla/api/slaApi';
import { usersApi } from '@/features/users/api/usersApi';
import { incidentsApi } from '../api/incidentsApi';
import { EditIncidentDialog } from '../components/EditIncidentDialog';
import { StatusTransitionCard } from '../components/StatusTransitionCard';
import { SlaStatusCard } from '../components/SlaStatusCard';
import { CommentSection } from '../components/CommentSection';
import { AttachmentSection } from '../components/AttachmentSection';
import { IncidentActivityTab } from '../components/IncidentActivityTab';

const UNASSIGNED = '__unassigned__';

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const incidentId = Number(id);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const incidentQuery = useQuery({
    queryKey: ['incidents', incidentId],
    queryFn: () => incidentsApi.getById(incidentId),
    enabled: Number.isFinite(incidentId),
  });

  const slaQuery = useQuery({
    queryKey: ['incidents', incidentId, 'sla'],
    queryFn: () => slaApi.getIncidentSla(incidentId),
    enabled: Number.isFinite(incidentId),
    retry: false,
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => usersApi.getAll({ page: 0, size: 100 }),
  });

  const assignMutation = useMutation({
    mutationFn: (assignedToId: number | null) =>
      incidentsApi.assign(incidentId, assignedToId),
    onSuccess: () => {
      toast.success('Assignee updated');
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId] });
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
    },
    onError: () => {
      toast.error('Failed to assign incident');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => incidentsApi.delete(incidentId),
    onSuccess: () => {
      toast.success('Incident deleted');
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate('/incidents');
    },
    onError: () => {
      toast.error('Failed to delete incident');
    },
  });

  if (incidentQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (incidentQuery.isError || !incidentQuery.data) {
    return (
      <ErrorState
        message="Could not load incident details."
        onRetry={() => void incidentQuery.refetch()}
      />
    );
  }

  const incident = incidentQuery.data;
  const canManage = user && (user.role === 'INCIDENT_MANAGER' || user.role === 'ADMIN');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/incidents">
            <ArrowLeft className="h-4 w-4" />
            Back to incidents
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          </RoleGuard>
          <RoleGuard allowedRoles={['ADMIN']}>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </RoleGuard>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <CardTitle className="text-xl">
                  #{incident.id} {incident.title}
                </CardTitle>
                <div className="flex gap-2">
                  <SeverityBadge severity={incident.severity} />
                  <StatusBadge status={incident.status} />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm text-foreground">
                {incident.description}
              </p>
            </CardContent>
          </Card>

          <Tabs defaultValue="comments">
            <TabsList>
              <TabsTrigger value="comments">Comments{incident.investigation?.commentCount != null && ` (${incident.investigation.commentCount})`}</TabsTrigger>
              <TabsTrigger value="attachments">
                Attachments{incident.investigation?.attachmentCount != null && ` (${incident.investigation.attachmentCount})`}
              </TabsTrigger>
              {canManage && <TabsTrigger value="activity">Activity</TabsTrigger>}
            </TabsList>
            <TabsContent value="comments">
              <CommentSection incidentId={incident.id} />
            </TabsContent>
            <TabsContent value="attachments">
              <AttachmentSection incidentId={incident.id} />
            </TabsContent>
            {canManage && (
              <TabsContent value="activity">
                <IncidentActivityTab incidentId={incident.id} />
              </TabsContent>
            )}
          </Tabs>
        </div>

        <div className="space-y-4">
          <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
            <StatusTransitionCard
              incidentId={incident.id}
              currentStatus={incident.status}
            />
          </RoleGuard>

          <SlaStatusCard sla={slaQuery.data ?? incident.sla} />

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Assignee</span>
                {canManage ? (
                  <Select
                    value={incident.assignedTo ? String(incident.assignedTo.id) : UNASSIGNED}
                    onValueChange={(v) =>
                      assignMutation.mutate(v === UNASSIGNED ? null : Number(v))
                    }
                    disabled={assignMutation.isPending}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                      {usersQuery.data?.content.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          {u.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p>{incident.assignedTo?.username ?? 'Unassigned'}</p>
                )}
              </div>

              <div className="flex justify-between border-t pt-2">
                <span className="text-muted-foreground">Reporter</span>
                <span className="font-medium">{incident.createdBy.username}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Service</span>
                <span className="font-medium">{incident.serviceTitle ?? '—'}</span>
              </div>

              <div className="space-y-1 border-t pt-2 text-xs text-muted-foreground">
                <p>Created: {new Date(incident.createdAt).toLocaleString()}</p>
                {incident.acknowledgedAt && (
                  <p>Acknowledged: {new Date(incident.acknowledgedAt).toLocaleString()}</p>
                )}
                {incident.resolvedAt && (
                  <p>Resolved: {new Date(incident.resolvedAt).toLocaleString()}</p>
                )}
                {incident.closedAt && (
                  <p>Closed: {new Date(incident.closedAt).toLocaleString()}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <EditIncidentDialog incident={incident} open={editOpen} onOpenChange={setEditOpen} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete incident #${incident.id}?`}
        description="This permanently deletes the incident, its comments, attachments, and SLA record."
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
