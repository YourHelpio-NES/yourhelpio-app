import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../../../api/auth/auth.api';
import { useAuthStore } from '../../../store/auth.store';

export function useAccountProfile() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const login = useAuthStore((state) => state.login);
  const client = useQueryClient();
  const key = ['profile', user?.id] as const;
  const profile = useQuery({
    queryKey: key,
    queryFn: async () => (await authApi.getMe()).data.user,
    enabled: !!user,
    retry: false,
  });

  const applyUser = (updated: NonNullable<typeof user>) => {
    if (token && useAuthStore.getState().accessToken === token) {
      login(token, updated);
      client.setQueryData(key, updated);
    }
  };
  return { profile, currentUser: profile.data ?? user, applyUser };
}
