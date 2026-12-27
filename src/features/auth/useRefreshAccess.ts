import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './context/AuthContext';

export function useRefreshAccess() {
  const queryClient = useQueryClient();
  const { refreshUser, resetAccess } = useAuth();

  return async () => {
    resetAccess();
    await refreshUser();
    await Promise.all(['teams', 'users', 'services'].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ));
  };
}
