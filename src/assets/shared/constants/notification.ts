import type { Notification } from '../../../api/notifications/notifications.api';

export type NotificationFilter = 'all' | 'learning' | 'system';

export interface NotificationGroup {
  dateLabel: string;
  items: Notification[];
}

export const NOTIFICATION_FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: 'all', label: 'Всі' },
  { value: 'learning', label: 'Навчання' },
  { value: 'system', label: 'Система' },
];
