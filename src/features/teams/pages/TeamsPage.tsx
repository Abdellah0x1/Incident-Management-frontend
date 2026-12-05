import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { teamsApi } from '../api/teamsApi';
import { Pagination } from '@/shared/components/Pagination';

export function TeamsPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['teams', page],
    queryFn: () => teamsApi.getAll({ page, size: 20 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Teams</h1>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading teams...</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {data?.content.map((team) => (
              <li key={team.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{team.name}</p>
                  <p className="text-slate-500">{team.description}</p>
                </div>
                <span className="text-xs text-slate-500">{team.memberCount} members</span>
              </li>
            ))}
          </ul>
        )}
      </div>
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
