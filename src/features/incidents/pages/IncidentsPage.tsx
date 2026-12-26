import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/shared/components/Pagination';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { SeverityBadge } from '@/shared/components/SeverityBadge';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useTeamDirectory } from '@/features/teams/api/useTeamDirectory';
import { ChoicePicker, type Choice } from '../components/ChoicePicker';
import { incidentsApi } from '../api/incidentsApi';
import type { IncidentSeverity, IncidentStatus } from '../types/incident.types';
import { CreateIncidentDialog } from '../components/CreateIncidentDialog';

const ALL = '__all__';

export function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const [page, setPage] = useState(0);
  const [keywordInput, setKeywordInput] = useState(initialQuery);
  const [debouncedKeyword, setDebouncedKeyword] = useState(initialQuery);

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    setKeywordInput(paramQ);
    setDebouncedKeyword(paramQ);
    setPage(0);
  }, [searchParams]);
  const [status, setStatus] = useState<string>(ALL);
  const [severity, setSeverity] = useState<string>(ALL);
  const [service, setService] = useState<Choice | null>(null);
  const [assignee, setAssignee] = useState<Choice | null>(null);
  const [teamId, setTeamId] = useState(ALL);
  const { accessKey } = useAuth();
  const teams = useTeamDirectory(true);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keywordInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const eligible = useQuery({
    queryKey: ['incidents', 'creation-services', accessKey],
    queryFn: ({ signal }) => incidentsApi.creationServices({ page: 0, size: 1 }, signal),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const canCreate = eligible.isSuccess && eligible.data.content.length > 0;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'incidents', 'list', accessKey, page,
      debouncedKeyword,
      status,
      severity,
      service?.id,
      assignee?.id,
      teamId,
      fromDate,
      toDate,
    ],
    queryFn: () =>
      incidentsApi.search({
        page,
        size: 20,
        q: debouncedKeyword || undefined,
        status: status !== ALL ? (status as IncidentStatus) : undefined,
        severity: severity !== ALL ? (severity as IncidentSeverity) : undefined,
        serviceId: service?.id,
        assignedToId: assignee?.id,
        teamId: teamId !== ALL ? Number(teamId) : undefined,
        from: fromDate ? `${fromDate}T00:00:00` : undefined,
        to: toDate ? `${toDate}T23:59:59` : undefined,
      }),
  });

  const hasActiveFilters =
    Boolean(keywordInput) ||
    status !== ALL ||
    severity !== ALL ||
    !!service || !!assignee || teamId !== ALL ||
    Boolean(fromDate) ||
    Boolean(toDate);

  const clearFilters = () => {
    setKeywordInput('');
    setDebouncedKeyword('');
    setStatus(ALL);
    setSeverity(ALL);
    setService(null);
    setAssignee(null);
    setTeamId(ALL);
    setFromDate('');
    setToDate('');
    setPage(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Incidents</h1>
          <p className="text-sm text-muted-foreground">
            Search, filter, and manage active and historical incidents
          </p>
        </div>
        {canCreate && <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Incident
        </Button>}
      </div>

      {eligible.isError && <p role="status" className="text-sm text-muted-foreground">
        Could not check which services you can create incidents for.{' '}
        <button className="underline" onClick={() => void eligible.refetch()}>Retry</button>
      </p>}
      <Card>
        <CardContent className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            type="search"
            placeholder="Search title or description..."
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            className="lg:col-span-2"
          />

          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(0);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Statuses</SelectItem>
              <SelectItem value="OPEN">OPEN</SelectItem>
              <SelectItem value="ACKNOWLEDGED">ACKNOWLEDGED</SelectItem>
              <SelectItem value="INVESTIGATING">INVESTIGATING</SelectItem>
              <SelectItem value="RESOLVED">RESOLVED</SelectItem>
              <SelectItem value="CLOSED">CLOSED</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={severity}
            onValueChange={(v) => {
              setSeverity(v);
              setPage(0);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Severities</SelectItem>
              <SelectItem value="CRITICAL">CRITICAL</SelectItem>
              <SelectItem value="HIGH">HIGH</SelectItem>
              <SelectItem value="MEDIUM">MEDIUM</SelectItem>
              <SelectItem value="LOW">LOW</SelectItem>
            </SelectContent>
          </Select>

          <ChoicePicker label="Filter by service" source={{ kind: 'catalog' }}
            value={service} empty="All services" onChange={(v) => { setService(v); setPage(0); }} />
          <ChoicePicker label="Filter by assignee" source={{ kind: 'directory' }}
            value={assignee} empty="All assignees" onChange={(v) => { setAssignee(v); setPage(0); }} />
          <Select value={teamId} onValueChange={(v) => { setTeamId(v); setPage(0); }}>
            <SelectTrigger aria-label="Filter by team"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All teams</SelectItem>
              {Array.from(teams.data ?? []).map(([id, name]) => (
                <SelectItem key={id} value={String(id)}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
            <Input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(0);
              }}
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(0);
              }}
            />
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load incidents." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          title="No incidents found"
          description="Try adjusting your filters or create a new incident."
          action={
            hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>Reporter</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((incident) => (
                <TableRow key={incident.id}>
                  <TableCell className="font-medium">
                    <Link
                      to={`/incidents/${incident.id}`}
                      className="text-primary hover:underline"
                    >
                      #{incident.id} {incident.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <SeverityBadge severity={incident.severity} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={incident.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {incident.assignedTo?.username ?? 'Unassigned'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {incident.createdBy.username}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(incident.createdAt).toLocaleString()}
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

      {canCreate && createOpen && <CreateIncidentDialog open onOpenChange={setCreateOpen} />}
    </div>
  );
}
