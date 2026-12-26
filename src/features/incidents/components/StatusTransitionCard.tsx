import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { incidentsApi } from '../api/incidentsApi';
import { useIncidentChange } from '../api/useIncident';
import type { IncidentAction, IncidentResponse, IncidentStatus } from '../types/incident.types';

const transitions: [IncidentAction, IncidentStatus, string][] = [
  ['ACKNOWLEDGE', 'ACKNOWLEDGED', 'Acknowledge'],
  ['INVESTIGATE', 'INVESTIGATING', 'Start investigation'],
  ['RESOLVE', 'RESOLVED', 'Resolve'],
  ['REOPEN', 'OPEN', 'Reopen'],
  ['CLOSE', 'CLOSED', 'Close'],
];

export function StatusTransitionCard({ incident }: { incident: IncidentResponse }) {
  const [confirm, setConfirm] = useState(false);
  const actions = transitions.filter(([action]) => incident.allowedActions?.includes(action));
  const change = useIncidentChange(incident.id);
  const mutation = useMutation({
    mutationFn: (status: IncidentStatus) => incidentsApi.transitionStatus(incident.id, status),
    ...change,
  });
  if (!actions.length) return null;

  return (
    <Card>
      <CardHeader className="pb-3"><CardTitle className="text-sm">Workflow</CardTitle></CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {actions.map(([action, status, label]) => (
          <Button key={action} size="sm" variant={action === 'CLOSE' ? 'outline' : 'default'}
            disabled={mutation.isPending}
            onClick={() => action === 'CLOSE' ? setConfirm(true) : mutation.mutate(status)}>
            {label}
          </Button>
        ))}
        {incident.allowedActions?.includes('CLOSE') && (
          <ConfirmDialog open={confirm} onOpenChange={setConfirm} loading={mutation.isPending}
            title={`Close incident #${incident.id}?`} description="Closing is final. A closed incident cannot be reopened."
            confirmLabel="Close incident" onConfirm={() => mutation.mutate('CLOSED')} />
        )}
      </CardContent>
    </Card>
  );
}
