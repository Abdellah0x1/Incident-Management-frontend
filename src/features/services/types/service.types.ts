export type ServiceStatus = 'OPERATIONAL' | 'DEGRADED' | 'DOWN';

export interface ServiceResponse {
  id: number;
  title: string;
  description: string;
  status: ServiceStatus;
  createdAt: string;
  ownerTeamId?: number | null;
  supportingTeamIds?: number[];
}

export interface ServiceOwnership {
  ownerTeamId: number;
  supportingTeamIds: number[];
}

export interface CreateServiceRequest extends ServiceOwnership {
  title: string;
  description: string;
}

export interface UpdateServiceRequest {
  title?: string;
  description?: string;
}
