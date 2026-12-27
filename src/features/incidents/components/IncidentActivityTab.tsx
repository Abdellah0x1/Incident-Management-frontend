import { useAuth } from '@/features/auth/context/AuthContext';
import { ErrorState } from '@/shared/components/ErrorState';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditApi } from '@/features/audit/api/auditApi';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/shared/components/Pagination';

export function IncidentActivityTab({ incidentId }: { incidentId: number }) {
  const { accessKey } = useAuth();
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['audit', 'incident', incidentId, accessKey, page],
    gcTime: 0,
    staleTime: 0,
    queryFn: ({ signal }) => auditApi.getByIncident(incidentId, { page, size: 15 }, signal),
  });

  if (isError) return <ErrorState message="Could not load audit history." onRetry={() => void refetch()} />;
  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (!data || data.content.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No activity recorded.</p>;
  }

  return (
    <div className="space-y-3">
      {data.content.map((entry) => (
        <div key={entry.id} className="flex items-start justify-between rounded-lg border bg-card p-3 text-sm">
          <div>
            <p className="font-medium">
              {entry.action}{' '}
              <span className="font-normal text-muted-foreground">
                by {entry.actorUsername ?? 'System'}
              </span>
            </p>
            {(entry.oldValue || entry.newValue) && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {entry.oldValue ?? '—'} → {entry.newValue ?? '—'}
              </p>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            {new Date(entry.timestamp).toLocaleString()}
          </span>
        </div>
      ))}

      <Pagination
        page={data.page}
        totalPages={data.totalPages}
        totalElements={data.totalElements}
        onPageChange={setPage}
      />
    </div>
  );
}
