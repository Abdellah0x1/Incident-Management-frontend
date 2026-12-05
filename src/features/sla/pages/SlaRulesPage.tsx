import { useQuery } from '@tanstack/react-query';
import { slaApi } from '../api/slaApi';
import { SeverityBadge } from '@/shared/components/SeverityBadge';

export function SlaRulesPage() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['sla-rules'],
    queryFn: slaApi.getAllRules,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">SLA Rules</h1>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {isLoading ? (
          <p className="p-4 text-sm text-slate-500">Loading SLA rules...</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Response (min)</th>
                <th className="px-4 py-3">Resolution (min)</th>
                <th className="px-4 py-3">Warning (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3">
                    <SeverityBadge severity={rule.severity} />
                  </td>
                  <td className="px-4 py-3">{rule.responseMinutes}</td>
                  <td className="px-4 py-3">{rule.resolutionMinutes}</td>
                  <td className="px-4 py-3">{rule.warningPercent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
