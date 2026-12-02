import { useQuery } from '@tanstack/react-query';
import type { ScheduleItem } from '../../../api/schedule/schedule.types';
import { scheduleApi } from '../../../api/schedule/schedule.api';
import { useAuthStore } from '../../../store/auth.store';

const emptySchedule: ScheduleItem[] = [];

export const useTasksSchedule = (days = 14) => {
  const userId = useAuthStore((state) => state.user?.id);
  const query = useQuery({
    queryKey: ['student-schedule', userId, days],
    queryFn: async ({ signal }) => (await scheduleApi.getSchedule({ days }, signal)).data.items,
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: false,
  });

  return {
    items: query.data ?? emptySchedule,
    isLoading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
};
