import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { SeverityBadge } from '@/shared/components/SeverityBadge';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { IncidentSummaryResponse } from '@/features/incidents/types/incident.types';

export function RecentIncidentsCard({ incidents }: { incidents: IncidentSummaryResponse[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">Recent Incidents</CardTitle>
          <CardDescription>Latest reported incidents</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/incidents">View all</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {incidents.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No incidents yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Incident</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assignee</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incidents.map((inc) => (
                <TableRow key={inc.id}>
                  <TableCell className="font-medium">
                    <Link
                      to={`/incidents/${inc.id}`}
                      className="text-primary hover:underline"
                    >
                      #{inc.id} {inc.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <SeverityBadge severity={inc.severity} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={inc.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {inc.assignedTo?.username ?? 'Unassigned'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
