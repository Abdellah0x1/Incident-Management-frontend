import { http } from '@/shared/api/http';
import type { MessageResponse, PageParams, PageResponse } from '@/shared/types/pagination';
import type { NotificationResponse } from '../types/notification.types';

export const notificationsApi = {
  getMine: (unreadOnly = false, params?: PageParams) =>
    http
      .get<PageResponse<NotificationResponse>>('/api/notifications', {
        params: { unreadOnly, ...params },
      })
      .then((r) => r.data),

  getUnreadCount: () =>
    http
      .get<{ unreadCount: number }>('/api/notifications/unread-count')
      .then((r) => r.data.unreadCount),

  markAsRead: (id: number) =>
    http.patch<NotificationResponse>(`/api/notifications/${id}/read`).then((r) => r.data),

  markAllAsRead: () =>
    http.patch<MessageResponse>('/api/notifications/read-all').then((r) => r.data),
};
