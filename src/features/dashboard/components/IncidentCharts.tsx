import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { IncidentSeverity, IncidentStatus } from '@/features/incidents/types/incident.types';
import type { DashboardStatsResponse } from '../types/dashboard.types';

const STATUS_COLORS: Record<IncidentStatus, string> = {
  OPEN: '#e11d48',
  ACKNOWLEDGED: '#2563eb',
  INVESTIGATING: '#0284c7',
  RESOLVED: '#10b981',
  CLOSED: '#64748b',
};

const SEVERITY_COLORS: Record<IncidentSeverity, string> = {
  LOW: '#64748b',
  MEDIUM: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#dc2626',
};

const STATUS_ORDER: IncidentStatus[] = [
  'OPEN',
  'ACKNOWLEDGED',
  'INVESTIGATING',
  'RESOLVED',
  'CLOSED',
];

const SEVERITY_ORDER: IncidentSeverity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export function IncidentCharts({ stats }: { stats: DashboardStatsResponse }) {
  const statusData = STATUS_ORDER.map((status) => ({
    name: status,
    value: stats.incidentsByStatus[status] ?? 0,
    color: STATUS_COLORS[status],
  })).filter((d) => d.value > 0);

  const severityData = SEVERITY_ORDER.map((severity) => ({
    name: severity,
    count: stats.incidentsBySeverity[severity] ?? 0,
    color: SEVERITY_COLORS[severity],
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Incidents by Severity</CardTitle>
          <CardDescription>Breakdown by impact level</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={severityData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {severityData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Incidents by Status</CardTitle>
          <CardDescription>Distribution across lifecycle stages</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {statusData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No incident data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
