import { axiosInstance } from '../axios-instance';

export interface Notification {
  id: number;
  type: string;
  message: string;
  payload: { course_id?: number; topic_id?: number } | null;
  is_read: boolean;
  created_at: string;
}

interface NotificationsPage {
  notifications: Notification[];
  unread_count: number;
  total: number;
  page: number;
  pages: number;
}

export const notificationsApi = {
  list: (page: number, signal: AbortSignal) =>
    axiosInstance.get<NotificationsPage>('/notifications', { params: { page }, signal }),

  markRead: (id: number) => axiosInstance.patch<Notification>(`/notifications/${id}/read`),

  markAllRead: () => axiosInstance.patch('/notifications/read-all'),
};
