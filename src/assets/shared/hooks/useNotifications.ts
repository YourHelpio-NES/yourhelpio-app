import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../../../api/notifications/notifications.api';
import { useAuthStore } from '../../../store/auth.store';
import showToast from '../../../components/toast/show';
import { ToastTypeEnum } from '../constants/custom-toast';
import { getErrorMessage } from '../utils/getErrorMessage';

const notificationsKey = (userId: number | undefined) => ['notifications', userId] as const;

export function useNotifications() {
  const userId = useAuthStore((state) => state.user?.id);
  const accessToken = useAuthStore((state) => state.accessToken);

  return useInfiniteQuery({
    queryKey: notificationsKey(userId),
    enabled: !!accessToken && userId !== undefined,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await notificationsApi.list(pageParam, signal);
      return data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.pages ? lastPage.page + 1 : undefined,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationsRead() {
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | 'all') => {
      if (id === 'all') {
        await notificationsApi.markAllRead();
      } else {
        await notificationsApi.markRead(id);
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey(userId) }),
    onError: (error) =>
      showToast(
        ToastTypeEnum.ERROR,
        'Помилка',
        getErrorMessage(error, 'Не вдалося позначити сповіщення як прочитані')
      ),
  });
}
