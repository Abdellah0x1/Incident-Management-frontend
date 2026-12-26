import type { SlaStatusResponse } from '@/features/sla/types/sla.types';
import type { PageParams } from '@/shared/types/pagination';

export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type IncidentStatus =
  | 'OPEN'
  | 'ACKNOWLEDGED'
  | 'INVESTIGATING'
  | 'RESOLVED'
  | 'CLOSED';

export type IncidentAction =
  | 'READ_SUMMARY' | 'READ_DESCRIPTION' | 'READ_SERVICES' | 'READ_PUBLIC_TIMELINE'
  | 'READ_COMMENTS' | 'READ_ATTACHMENTS' | 'READ_AUDIT' | 'DOWNLOAD_ATTACHMENT'
  | 'EDIT' | 'ASSIGN' | 'CHANGE_SEVERITY' | 'COMMENT' | 'UPLOAD_ATTACHMENT'
  | 'ACKNOWLEDGE' | 'INVESTIGATE' | 'RESOLVE' | 'REOPEN' | 'CLOSE';

export interface UserSummary { id: number; username: string }
export type AssigneeChoice = UserSummary;
export interface ServiceChoice { id: number; title: string }
export type PublicTimelineEvent =
  | { type: 'CREATED'; timestamp: string }
  | { type: 'STATUS_CHANGED'; timestamp: string; fromStatus: IncidentStatus; toStatus: IncidentStatus };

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
  allowedActions?: IncidentAction[];
  investigation?: { commentCount?: number | null; attachmentCount?: number | null };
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
  teamId?: number;
  from?: string;
  to?: string;
  q?: string;
}

export interface CreateIncidentRequest {
  title: string;
  description: string;
  severity: IncidentSeverity;
  assignedToId?: number | null;
  serviceId: number;
}

export interface UpdateIncidentRequest {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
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
