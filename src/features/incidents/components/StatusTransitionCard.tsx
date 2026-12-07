import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { incidentsApi } from '../api/incidentsApi';
import type { IncidentStatus } from '../types/incident.types';

const VALID_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  OPEN: ['ACKNOWLEDGED', 'CLOSED'],
  ACKNOWLEDGED: ['INVESTIGATING', 'CLOSED'],
  INVESTIGATING: ['RESOLVED', 'CLOSED'],
  RESOLVED: ['CLOSED', 'OPEN'],
  CLOSED: [],
};

const ACTION_LABELS: Record<IncidentStatus, string> = {
  OPEN: 'Reopen',
  ACKNOWLEDGED: 'Acknowledge',
  INVESTIGATING: 'Start Investigation',
  RESOLVED: 'Resolve',
  CLOSED: 'Close',
};

export function StatusTransitionCard({
  incidentId,
  currentStatus,
}: {
  incidentId: number;
  currentStatus: IncidentStatus;
}) {
  const queryClient = useQueryClient();
  const nextStatuses = VALID_TRANSITIONS[currentStatus] ?? [];

  const mutation = useMutation({
    mutationFn: (target: IncidentStatus) => incidentsApi.transitionStatus(incidentId, target),
    onSuccess: (updated) => {
      toast.success(`Status updated to ${updated.status}`);
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId] });
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: () => {
      toast.error('Invalid status transition');
    },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Workflow Transitions</CardTitle>
      </CardHeader>
      <CardContent>
        {nextStatuses.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            This incident is closed. No further transitions available.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((target) => (
              <Button
                key={target}
                size="sm"
                variant={target === 'CLOSED' ? 'outline' : 'default'}
                disabled={mutation.isPending}
                onClick={() => mutation.mutate(target)}
              >
                {ACTION_LABELS[target]}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
