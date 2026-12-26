import { http } from '@/shared/api/http';
import type { PageParams, PageResponse } from '@/shared/types/pagination';
import type {
  AttachmentResponse,
  CommentResponse,
  CreateCommentRequest,
  CreateIncidentRequest,
  IncidentResponse,
  IncidentSearchParams,
  IncidentStatus,
  IncidentSummaryResponse,
  UpdateIncidentRequest,
  AssigneeChoice,
  ServiceChoice,
  PublicTimelineEvent,
} from '../types/incident.types';

type Choices = PageParams & { q?: string };

function incidentPage<T>(path: string, params: Choices, signal?: AbortSignal) {
  return http.get<PageResponse<T>>('/api/incidents/' + path, { params, signal }).then((r) => r.data);
}

export const incidentsApi = {
  search: (params?: IncidentSearchParams) =>
    http
      .get<PageResponse<IncidentSummaryResponse>>('/api/incidents', { params })
      .then((r) => r.data),

  getById: (id: number, signal?: AbortSignal) =>
    http.get<IncidentResponse>(`/api/incidents/${id}`, { signal }).then((r) => r.data),

  timeline: (id: number, params: PageParams, signal?: AbortSignal) =>
    incidentPage<PublicTimelineEvent>(`${id}/timeline`, params, signal),

  creationServices: (params: Choices, signal?: AbortSignal) =>
    incidentPage<ServiceChoice>('creation-services', params, signal),

  creationAssignees: (serviceId: number, params: Choices, signal?: AbortSignal) =>
    incidentPage<AssigneeChoice>(`creation-services/${serviceId}/assignees`, params, signal),

  assignees: (id: number, params: Choices, signal?: AbortSignal) =>
    incidentPage<AssigneeChoice>(`${id}/assignees`, params, signal),

  download: (id: number, attachmentId: number, signal?: AbortSignal) =>
    http.get<Blob>(`/api/incidents/${id}/attachments/${attachmentId}/download`, {
      responseType: 'blob', signal,
    }).then((r) => r.data),

  create: (payload: CreateIncidentRequest) =>
    http.post<IncidentResponse>('/api/incidents', payload).then((r) => r.data),

  update: (id: number, payload: UpdateIncidentRequest) =>
    http.put<IncidentResponse>(`/api/incidents/${id}`, payload).then((r) => r.data),

  transitionStatus: (id: number, status: IncidentStatus) =>
    http
      .patch<IncidentResponse>(`/api/incidents/${id}/status`, { status })
      .then((r) => r.data),

  assign: (id: number, assignedToId: number | null) =>
    http
      .patch<IncidentResponse>(`/api/incidents/${id}/assign`, { assignedToId })
      .then((r) => r.data),

  delete: (id: number) =>
    http.delete<void>(`/api/incidents/${id}`).then((r) => r.data),

  // Comments
  getComments: (incidentId: number, params?: PageParams, signal?: AbortSignal) =>
    http
      .get<PageResponse<CommentResponse>>(`/api/incidents/${incidentId}/comments`, { params, signal })
      .then((r) => r.data),

  addComment: (incidentId: number, payload: CreateCommentRequest) =>
    http
      .post<CommentResponse>(`/api/incidents/${incidentId}/comments`, payload)
      .then((r) => r.data),

  deleteComment: (incidentId: number, commentId: number) =>
    http
      .delete<void>(`/api/incidents/${incidentId}/comments/${commentId}`)
      .then((r) => r.data),

  // Attachments
  getAttachments: (incidentId: number, params?: PageParams, signal?: AbortSignal) =>
    http
      .get<PageResponse<AttachmentResponse>>(`/api/incidents/${incidentId}/attachments`, {
        params, signal,
      })
      .then((r) => r.data),

  uploadAttachment: (incidentId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return http
      .post<AttachmentResponse>(`/api/incidents/${incidentId}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  deleteAttachment: (incidentId: number, attachmentId: number) =>
    http
      .delete<void>(`/api/incidents/${incidentId}/attachments/${attachmentId}`)
      .then((r) => r.data),
};
