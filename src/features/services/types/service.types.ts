export type ServiceStatus = 'OPERATIONAL' | 'DEGRADED' | 'DOWN';

export interface ServiceResponse {
  id: number;
  title: string;
  description: string;
  status: ServiceStatus;
  createdAt: string;
}

export interface CreateServiceRequest {
  title: string;
  description: string;
}

export interface UpdateServiceRequest {
  title?: string;
  description?: string;
}
