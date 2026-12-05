import { http } from '@/shared/api/http';
import type { IncidentSeverity } from '@/features/incidents/types/incident.types';
import type { SlaRuleRequest, SlaRuleResponse, SlaStatusResponse } from '../types/sla.types';

export const slaApi = {
  getAllRules: () =>
    http.get<SlaRuleResponse[]>('/api/sla-rules').then((r) => r.data),

  getRuleBySeverity: (severity: IncidentSeverity) =>
    http.get<SlaRuleResponse>(`/api/sla-rules/${severity}`).then((r) => r.data),

  upsertRule: (payload: SlaRuleRequest) =>
    http.put<SlaRuleResponse>('/api/sla-rules', payload).then((r) => r.data),

  deleteRule: (id: number) =>
    http.delete<void>(`/api/sla-rules/${id}`).then((r) => r.data),

  getIncidentSla: (incidentId: number) =>
    http.get<SlaStatusResponse>(`/api/incidents/${incidentId}/sla`).then((r) => r.data),
};
