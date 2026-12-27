import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ErrorState } from '@/shared/components/ErrorState';
import { Pagination } from '@/shared/components/Pagination';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { incidentsApi } from '../api/incidentsApi';

export function Timeline({ incidentId }: { incidentId: number }) {
  const { accessKey } = useAuth();
  const [page, setPage] = useState(0);
  const { data, isError, refetch } = useQuery({
    queryKey: ['incidents', incidentId, 'timeline', accessKey, page],
    queryFn: ({ signal }) => incidentsApi.timeline(incidentId, { page, size: 15 }, signal),
  });

  if (isError) return <ErrorState message="Could not load the timeline." onRetry={() => void refetch()} />;
  if (!data) return <p role="status">Loading timeline…</p>;
  if (!data.content.length) return <p className="text-sm text-muted-foreground">No public events yet.</p>;

  return (
    <div className="rounded-lg border bg-card px-5 py-3">
      <ol className="ml-1 border-l">
        {data.content.map((entry, index) => (
          <li className="relative space-y-1 py-3 pl-5 text-sm" key={index}>
            <span className="absolute -left-1 top-5 size-2 rounded-full bg-primary" />
            {entry.type === 'CREATED' ? <strong>Incident created</strong> :
              entry.type === 'STATUS_CHANGED' && (
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.fromStatus} /> → <StatusBadge status={entry.toStatus} />
                </div>
              )}
            <time className="block text-xs text-muted-foreground" dateTime={entry.timestamp}>
              {new Date(entry.timestamp).toLocaleString()}
            </time>
          </li>
        ))}
      </ol>
      <Pagination {...data} onPageChange={setPage} />
    </div>
  );
}
