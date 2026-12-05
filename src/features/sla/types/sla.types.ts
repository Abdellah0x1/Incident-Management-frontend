import type { IncidentSeverity } from '@/features/incidents/types/incident.types';

export type SlaState = 'ACTIVE' | 'WARNING' | 'BREACHED' | 'MET';

export interface SlaRuleResponse {
  id: number;
  severity: IncidentSeverity;
  responseMinutes: number;
  resolutionMinutes: number;
  warningPercent: number;
}

export interface SlaRuleRequest {
  severity: IncidentSeverity;
  responseMinutes: number;
  resolutionMinutes: number;
  warningPercent: number;
}

export interface SlaStatusResponse {
  responseDeadline: string;
  resolutionDeadline: string;
  responseState: SlaState;
  resolutionState: SlaState;
}
