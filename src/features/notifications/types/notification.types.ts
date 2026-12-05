export type NotificationType =
  | 'INCIDENT_CREATED'
  | 'INCIDENT_ASSIGNED'
  | 'STATUS_CHANGED'
  | 'COMMENT_ADDED'
  | 'SLA_WARNING'
  | 'SLA_BREACHED'
  | 'SYSTEM_ALERT';

export interface NotificationResponse {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  incidentId: number | null;
  createdAt: string;
}
