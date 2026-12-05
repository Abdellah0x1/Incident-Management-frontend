import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../api/notificationsApi';
import { Pagination } from '@/shared/components/Pagination';

export function NotificationsPage() {
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', page],
    queryFn: () => notificationsApi.getMine(false, { page, size: 20 }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <button
          type="button"
          onClick={() => markAllMutation.mutate()}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
        >
          Mark all as read
        </button>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading notifications...</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {data?.content.map((n) => (
              <li key={n.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className={`font-semibold ${n.read ? 'text-slate-600' : 'text-slate-900'}`}>
                    {n.title}
                  </p>
                  <p className="text-slate-500">{n.message}</p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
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
