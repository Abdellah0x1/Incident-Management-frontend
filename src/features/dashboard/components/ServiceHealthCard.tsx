import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ServiceStatus } from '@/features/services/types/service.types';

const SERVICE_META: Record<ServiceStatus, { label: string; dot: string; bar: string }> = {
  OPERATIONAL: { label: 'Operational', dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
  DEGRADED: { label: 'Degraded', dot: 'bg-amber-500', bar: 'bg-amber-500' },
  DOWN: { label: 'Down', dot: 'bg-red-600', bar: 'bg-red-600' },
};

const ORDER: ServiceStatus[] = ['OPERATIONAL', 'DEGRADED', 'DOWN'];

export function ServiceHealthCard({
  servicesByStatus,
}: {
  servicesByStatus: Record<ServiceStatus, number>;
}) {
  const total = ORDER.reduce((sum, s) => sum + (servicesByStatus[s] ?? 0), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Service Health</CardTitle>
        <CardDescription>{total} monitored services</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {ORDER.map((status) => {
          const count = servicesByStatus[status] ?? 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          const meta = SERVICE_META[status];
          return (
            <div key={status} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
                <span className="text-muted-foreground">
                  {count} ({pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className={`h-full ${meta.bar}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
