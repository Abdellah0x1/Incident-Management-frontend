import { useMutation } from '@tanstack/react-query';
import { incidentsApi } from '../api/incidentsApi';
import { ChoicePicker } from '../components/ChoicePicker';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { SeverityBadge } from '@/shared/components/SeverityBadge';
import { ErrorState } from '@/shared/components/ErrorState';
import { slaApi } from '@/features/sla/api/slaApi';
import { EditIncidentDialog } from '../components/EditIncidentDialog';
import { StatusTransitionCard } from '../components/StatusTransitionCard';
import { SlaStatusCard } from '../components/SlaStatusCard';
import { CommentSection } from '../components/CommentSection';
import { AttachmentSection } from '../components/AttachmentSection';
import { IncidentActivityTab } from '../components/IncidentActivityTab';
import { useIncident, useIncidentChange } from '../api/useIncident';
import { Timeline } from '../components/Timeline';
import type { IncidentAction } from '../types/incident.types';

export function IncidentDetailPage() {
  const incidentId = Number(useParams().id);
  if (!Number.isSafeInteger(incidentId) || incidentId <= 0) {
    return <p role="alert">Invalid incident number.</p>;
  }
  return <Workspace key={incidentId} incidentId={incidentId} />;
}

const tabActions: Record<string, IncidentAction> = {
  comments: 'READ_COMMENTS', attachments: 'READ_ATTACHMENTS', audit: 'READ_AUDIT',
};

function Workspace({ incidentId }: { incidentId: number }) {
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState('timeline');
  const incidentQuery = useIncident(incidentId);
  const change = useIncidentChange(incidentId);
  const assignment = useMutation({
    mutationFn: (userId: number | null) => incidentsApi.assign(incidentId, userId),
    ...change,
  });
  const slaQuery = useQuery({
    queryKey: ['incidents', incidentId, 'sla'],
    queryFn: () => slaApi.getIncidentSla(incidentId),
    enabled: Number.isFinite(incidentId),
    retry: false,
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
  const can = (action: IncidentAction) => incident.allowedActions?.includes(action) === true;
  const counts = incident.investigation;
  const currentTab = can(tabActions[tab]) ? tab : 'timeline';
  const openTab = async (value: string) => {
    if (value === 'timeline') return setTab(value);
    const fresh = await incidentQuery.refetch();
    if (fresh.isSuccess && fresh.data.allowedActions?.includes(tabActions[value])) setTab(value);
    else setTab('timeline');
  };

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
          {can('EDIT') && (
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Edit
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 break-words lg:col-span-2">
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

          <Tabs value={currentTab} onValueChange={(value) => void openTab(value)}>
            <TabsList aria-label="Incident information" className="h-auto flex-wrap justify-start">
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              {can('READ_COMMENTS') && (
                <TabsTrigger value="comments">
                  Comments{counts?.commentCount != null && ` (${counts.commentCount})`}
                </TabsTrigger>
              )}
              {can('READ_ATTACHMENTS') && (
                <TabsTrigger value="attachments">
                  Attachments{counts?.attachmentCount != null && ` (${counts.attachmentCount})`}
                </TabsTrigger>
              )}
              {can('READ_AUDIT') && <TabsTrigger value="audit">Audit</TabsTrigger>}
            </TabsList>
            <TabsContent value="timeline">
              {can('READ_PUBLIC_TIMELINE') ? <Timeline incidentId={incident.id} /> :
                <p className="text-sm text-muted-foreground">Timeline unavailable.</p>}
            </TabsContent>
            {currentTab === 'comments' && <TabsContent value="comments">
              <CommentSection incidentId={incident.id} canComment={can('COMMENT')} />
            </TabsContent>}
            {currentTab === 'attachments' && <TabsContent value="attachments">
              <AttachmentSection incidentId={incident.id} canUpload={can('UPLOAD_ATTACHMENT')}
                canDownload={can('DOWNLOAD_ATTACHMENT')} />
            </TabsContent>}
            {currentTab === 'audit' && <TabsContent value="audit">
              <IncidentActivityTab incidentId={incident.id} />
            </TabsContent>}
          </Tabs>
        </div>

        <div className="space-y-4">
          <StatusTransitionCard incident={incident} />

          <SlaStatusCard sla={slaQuery.data ?? incident.sla} />

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Assignee</span>
                {can('ASSIGN') ? (
                  <ChoicePicker label="Assign incident" value={incident.assignedTo} empty="Unassigned"
                    source={{ kind: 'incident', id: incidentId }} disabled={assignment.isPending}
                    onChange={(user) => assignment.mutate(user?.id ?? null)} />
                ) : <p>{incident.assignedTo?.username ?? 'Unassigned'}</p>}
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

      {can('EDIT') && editOpen && (
        <EditIncidentDialog incident={incident} open onOpenChange={setEditOpen} />
      )}
    </div>
  );
}
