import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditApi } from '../api/auditApi';
import { Pagination } from '@/shared/components/Pagination';

export function AuditPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['audit', page],
    queryFn: () => auditApi.getAll({ page, size: 20 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {isLoading ? (
          <p className="p-4 text-sm text-slate-500">Loading audit logs...</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data?.content.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-medium">{log.action}</td>
                  <td className="px-4 py-3">
                    {log.entityType} #{log.entityId}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{log.actorUsername ?? 'System'}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {log.oldValue ?? '—'} → {log.newValue ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
