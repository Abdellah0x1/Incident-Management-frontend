import type { IncidentStatus } from '@/features/incidents/types/incident.types';

const STATUS_CLASSES: Record<IncidentStatus, string> = {
  OPEN: 'bg-rose-100 text-rose-800',
  ACKNOWLEDGED: 'bg-blue-100 text-blue-800',
  INVESTIGATING: 'bg-indigo-100 text-indigo-800',
  RESOLVED: 'bg-emerald-100 text-emerald-800',
  CLOSED: 'bg-slate-200 text-slate-700',
};

export function StatusBadge({ status }: { status: IncidentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      {status}
    </span>
  );
}
