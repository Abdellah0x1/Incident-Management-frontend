import { Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { SlaState, SlaStatusResponse } from '@/features/sla/types/sla.types';

const SLA_STATE_CLASSES: Record<SlaState, string> = {
  ACTIVE: 'bg-blue-100 text-blue-800',
  WARNING: 'bg-amber-100 text-amber-800',
  BREACHED: 'bg-red-100 text-red-800',
  MET: 'bg-emerald-100 text-emerald-800',
};

export function SlaStatusCard({ sla }: { sla?: SlaStatusResponse | null }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Clock className="h-4 w-4 text-muted-foreground" />
          SLA Compliance
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!sla ? (
          <p className="text-xs text-muted-foreground">No SLA tracking record for this incident.</p>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Response SLA</p>
                <p className="text-xs text-muted-foreground">
                  Due {new Date(sla.responseDeadline).toLocaleString()}
                </p>
              </div>
              <Badge variant="secondary" className={SLA_STATE_CLASSES[sla.responseState]}>
                {sla.responseState}
              </Badge>
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <div>
                <p className="font-medium">Resolution SLA</p>
                <p className="text-xs text-muted-foreground">
                  Due {new Date(sla.resolutionDeadline).toLocaleString()}
                </p>
              </div>
              <Badge variant="secondary" className={SLA_STATE_CLASSES[sla.resolutionState]}>
                {sla.resolutionState}
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
