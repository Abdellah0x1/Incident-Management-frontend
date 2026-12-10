import { Activity, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { DashboardStatsResponse } from '../types/dashboard.types';

function formatMttr(minutes: number | null): string {
  if (minutes === null || Number.isNaN(minutes)) return '—';
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function KpiCards({ stats }: { stats: DashboardStatsResponse }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total Incidents
          </CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-mono text-2xl font-bold tabular-nums">{stats.totalIncidents}</div>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats.closedOrResolvedIncidents} resolved or closed
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Active Incidents
          </CardTitle>
          <AlertTriangle className="h-4 w-4 text-amber-500" />
        </CardHeader>
        <CardContent>
          <div className="font-mono text-2xl font-bold tabular-nums">{stats.activeIncidents}</div>
          <p className="mt-1 text-xs text-muted-foreground">
            Open, acknowledged, or investigating
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">SLA Alerts</CardTitle>
          <ShieldAlert className="h-4 w-4 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-destructive">
              {stats.slaBreachedCount}
            </span>
            <span className="text-xs text-muted-foreground">breached</span>
          </div>
          <div className="mt-1">
            <Badge variant="secondary" className="bg-amber-100 font-mono text-amber-800">
              {stats.slaWarningCount} warning
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Mean Time to Resolve
          </CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-mono text-2xl font-bold tabular-nums">
            {formatMttr(stats.averageResolutionMinutes)}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Average across resolved incidents
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
