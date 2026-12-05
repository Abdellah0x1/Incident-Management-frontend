import type { UserSummary } from '@/features/users/types/user.types';
import type { SlaStatusResponse } from '@/features/sla/types/sla.types';
import type { PageParams } from '@/shared/types/pagination';

export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type IncidentStatus =
  | 'OPEN'
  | 'ACKNOWLEDGED'
  | 'INVESTIGATING'
  | 'RESOLVED'
  | 'CLOSED';

export interface IncidentResponse {
  id: number;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  assignedTo: UserSummary | null;
  createdBy: UserSummary;
  serviceId: number | null;
  serviceTitle: string | null;
  createdAt: string;
  updatedAt: string | null;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  commentCount: number;
  attachmentCount: number;
  sla: SlaStatusResponse | null;
}

export interface IncidentSummaryResponse {
  id: number;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  assignedTo: UserSummary | null;
  createdBy: UserSummary;
  createdAt: string;
}

export interface IncidentSearchParams extends PageParams {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  assignedToId?: number;
  serviceId?: number;
  from?: string;
  to?: string;
  q?: string;
}

export interface CreateIncidentRequest {
  title: string;
  description: string;
  severity: IncidentSeverity;
  assignedToId?: number | null;
  serviceId?: number | null;
}

export interface UpdateIncidentRequest {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  serviceId?: number | null;
}

export interface CommentResponse {
  id: number;
  content: string;
  author: UserSummary;
  incidentId: number;
  createdAt: string;
}

export interface CreateCommentRequest {
  content: string;
}

export interface AttachmentResponse {
  id: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  uploadedBy: UserSummary;
  incidentId: number;
  uploadedAt: string;
  downloadUrl: string;
}
