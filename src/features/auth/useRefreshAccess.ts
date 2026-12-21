import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './context/AuthContext';

export function useRefreshAccess() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();

  return async () => {
    await refreshUser();
    await Promise.all(['teams', 'users', 'services', 'audit'].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ));
  };
}
