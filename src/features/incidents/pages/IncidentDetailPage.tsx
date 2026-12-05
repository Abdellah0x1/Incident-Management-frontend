import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { incidentsApi } from '../api/incidentsApi';
import { slaApi } from '@/features/sla/api/slaApi';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { SeverityBadge } from '@/shared/components/SeverityBadge';

export function IncidentDetailPage() {
  const { id } = useParams();
  const incidentId = Number(id);

  const { data: incident, isLoading } = useQuery({
    queryKey: ['incidents', incidentId],
    queryFn: () => incidentsApi.getById(incidentId),
    enabled: Number.isFinite(incidentId),
  });

  const { data: sla } = useQuery({
    queryKey: ['incidents', incidentId, 'sla'],
    queryFn: () => slaApi.getIncidentSla(incidentId),
    enabled: Number.isFinite(incidentId),
    retry: false,
  });

  if (isLoading) return <div className="text-sm text-slate-500">Loading incident...</div>;
  if (!incident) return <div className="text-sm text-red-600">Incident not found.</div>;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              #{incident.id} {incident.title}
            </h1>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
              {incident.description}
            </p>
          </div>
          <div className="flex gap-2">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
        </div>

        {sla && (
          <div className="mt-4 grid grid-cols-2 gap-4 rounded-md bg-slate-50 p-4 text-sm">
            <div>
              <span className="font-medium text-slate-700">Response SLA:</span>{' '}
              <span className="font-semibold">{sla.responseState}</span> (due{' '}
              {new Date(sla.responseDeadline).toLocaleString()})
            </div>
            <div>
              <span className="font-medium text-slate-700">Resolution SLA:</span>{' '}
              <span className="font-semibold">{sla.resolutionState}</span> (due{' '}
              {new Date(sla.resolutionDeadline).toLocaleString()})
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
