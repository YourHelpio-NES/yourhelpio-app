import type { Notification } from '../../../api/notifications/notifications.api';
import type { NotificationFilter, NotificationGroup } from '../constants/notification';

function parseNotificationDate(value: string): Date {
  return new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`);
}

export function getRelativeTime(isoString: string): string {
  const diff = Date.now() - parseNotificationDate(isoString).getTime();
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);

  if (minutes < 1) return 'щойно';
  if (minutes < 60) return `${minutes} хв тому`;
  if (hours < 24) return `${hours} год тому`;
  if (days === 1) return 'Вчора';
  return `${days} дн тому`;
}

function getDateLabel(isoString: string): string {
  const date = parseNotificationDate(isoString).toDateString();
  const today = new Date();
  if (date === today.toDateString()) return 'Сьогодні';
  today.setDate(today.getDate() - 1);
  if (date === today.toDateString()) return 'Вчора';
  return 'Раніше';
}

export function filterNotifications(
  items: Notification[],
  filter: NotificationFilter
): Notification[] {
  if (filter === 'all') return items;
  return items.filter(({ type }) => {
    const isLearning = type === 'TOPIC_READY' || type === 'TOPIC_SUGGESTIONS_READY';
    return filter === 'learning' ? isLearning : !isLearning;
  });
}

export function groupByDate(items: Notification[]): NotificationGroup[] {
  const ORDER = ['Сьогодні', 'Вчора', 'Раніше'];
  const map = new Map<string, Notification[]>();

  for (const item of items) {
    const label = getDateLabel(item.created_at);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(item);
  }

  return ORDER.filter((label) => map.has(label)).map((label) => ({
    dateLabel: label,
    items: map.get(label)!,
  }));
}
