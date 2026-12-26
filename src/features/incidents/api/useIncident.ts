import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/context/AuthContext';
import { incidentsApi } from './incidentsApi';

export function useIncident(id: number, enabled = true) {
  const { accessKey } = useAuth();
  return useQuery({
    queryKey: ['incidents', id, 'detail', accessKey],
    queryFn: ({ signal }) => incidentsApi.getById(id, signal),
    enabled,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}
