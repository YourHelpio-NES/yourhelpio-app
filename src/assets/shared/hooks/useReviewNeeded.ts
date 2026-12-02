import { useTasksSchedule } from './useTasksSchedule';
import { getTomorrowDateString } from '../utils/date';

export const useReviewNeeded = () => {
  const schedule = useTasksSchedule();
  const tomorrow = getTomorrowDateString();

  return {
    ...schedule,
    overdueItems: schedule.items.filter((item) => item.is_overdue),
    todayItems: schedule.items.filter((item) => item.is_today),
    tomorrowItems: schedule.items.filter((item) => item.next_review === tomorrow),
  };
};
