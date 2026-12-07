import type { IncidentSeverity, IncidentStatus } from '@/features/incidents/types/incident.types';
import type { ServiceStatus } from '@/features/services/types/service.types';

export interface DashboardStatsResponse {
  totalIncidents: number;
  activeIncidents: number;
  closedOrResolvedIncidents: number;
  incidentsByStatus: Record<IncidentStatus, number>;
  incidentsBySeverity: Record<IncidentSeverity, number>;
  servicesByStatus: Record<ServiceStatus, number>;
  slaWarningCount: number;
  slaBreachedCount: number;
  averageResolutionMinutes: number | null;
}
