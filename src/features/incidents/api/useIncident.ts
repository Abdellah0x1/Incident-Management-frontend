import { isAxiosError, isCancel } from 'axios';
import { toast } from 'sonner';
import type { IncidentResponse } from '../types/incident.types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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

export function useIncidentChange(id: number, done?: () => void) {
  const { accessKey } = useAuth();
  const client = useQueryClient();
  return {
    onSuccess: (updated: IncidentResponse) => {
      client.setQueryData(['incidents', id, 'detail', accessKey], updated);
      for (const key of ['incidents', 'dashboard', 'audit', 'notifications']) {
        void client.invalidateQueries({ queryKey: [key] });
      }
      toast.success(`Incident #${id} updated`);
      done?.();
    },
    onError: (error: unknown) => {
      const status = isAxiosError(error) && error.response?.status;
      if (status === 403 || status === 401 || isCancel(error)) return;
      if (status === 409 || status === 404) {
        void client.invalidateQueries({ queryKey: ['incidents', id] });
        toast.error(incidentError(error));
      } else toast.error('Could not save the incident. Check the current details before retrying.');
    },
  };
}

export function incidentError(error: unknown) {
  const code = isAxiosError(error) && error.response?.data?.code;
  switch (code) {
    case 'INELIGIBLE_ASSIGNEE': return 'This person no longer supports this service. Choose another assignee.';
    case 'INACTIVE_ASSIGNEE': return 'This account is inactive. Choose another assignee.';
    case 'PRIMARY_SERVICE_IMMUTABLE': return 'The primary service cannot be changed.';
    default: return 'The incident or your choices changed. Review the refreshed details.';
  }
}
