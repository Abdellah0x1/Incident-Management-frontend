import { useQuery } from '@tanstack/react-query';
import { teamsApi } from './teamsApi';

// The teams API only supports paging. Share one name index across all service rows and pickers.
export function useTeamDirectory(enabled: boolean) {
  return useQuery({
    queryKey: ['teams', 'directory'],
    enabled,
    queryFn: async ({ signal }) => {
      const names = new Map<number, string>();
      for (let page = 0; ; page++) {
        signal.throwIfAborted();
        const result = await teamsApi.getAll({ page, size: 50, sort: 'name' });
        if (result.page !== page) throw new Error('Unexpected team page');
        for (const team of result.content) names.set(team.id, team.name);
        if (result.last || page + 1 >= result.totalPages) return names;
      }
    },
  });
}
