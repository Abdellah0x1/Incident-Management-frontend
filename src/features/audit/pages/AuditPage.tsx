import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/shared/components/Pagination';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { useAuth } from '@/features/auth/context/AuthContext';
import { auditApi } from '../api/auditApi';

export function AuditPage() {
  const { user } = useAuth();
  const canReadIncidents = user?.role === 'ADMIN' || user?.role === 'INCIDENT_MANAGER';
  const [page, setPage] = useState(0);
  const [incidentFilter, setIncidentFilter] = useState('');

  const parsedIncidentId = Number(incidentFilter);
  const hasValidIncidentFilter =
    canReadIncidents && incidentFilter.trim() !== '' && Number.isInteger(parsedIncidentId) && parsedIncidentId > 0;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['audit', user?.id, user?.platformRole, user?.role, page, hasValidIncidentFilter ? parsedIncidentId : null],
    queryFn: () =>
      hasValidIncidentFilter
        ? auditApi.getByIncident(parsedIncidentId, { page, size: 20 })
        : auditApi.getAll({ page, size: 20 }),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-sm text-muted-foreground">
            Activity visible to your account
          </p>
        </div>

        {canReadIncidents && (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              placeholder="Filter by Incident ID..."
              value={incidentFilter}
              onChange={(e) => {
                setIncidentFilter(e.target.value);
                setPage(0);
              }}
              className="w-48"
            />
            {incidentFilter && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setIncidentFilter('');
                  setPage(0);
                }}
                aria-label="Clear filter"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load audit logs." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState title="No audit logs found" />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell>
                    {log.entityType === 'Incident' ? (
                      <Link
                        to={`/incidents/${log.entityId}`}
                        className="font-medium text-primary hover:underline"
                      >
                        Incident #{log.entityId}
                      </Link>
                    ) : (
                      <span>
                        {log.entityType} #{log.entityId}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {log.actorUsername ?? 'System'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {log.oldValue ?? '—'} → {log.newValue ?? '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(log.timestamp).toLocaleString()}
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
    </div>
  );
}
