import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/shared/components/ErrorState';
import { incidentsApi } from '@/features/incidents/api/incidentsApi';
import { dashboardApi } from '../api/dashboardApi';
import { KpiCards } from '../components/KpiCards';
import { IncidentCharts } from '../components/IncidentCharts';
import { ServiceHealthCard } from '../components/ServiceHealthCard';
import { RecentIncidentsCard } from '../components/RecentIncidentsCard';

export function DashboardPage() {
  const statsQuery = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: dashboardApi.getStats,
  });

  const recentQuery = useQuery({
    queryKey: ['incidents', 'recent'],
    queryFn: () => incidentsApi.search({ page: 0, size: 5 }),
  });

  const handleRefresh = () => {
    void statsQuery.refetch();
    void recentQuery.refetch();
  };

  if (statsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (statsQuery.isError || !statsQuery.data) {
    return (
      <ErrorState
        message="Failed to load dashboard statistics."
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  const stats = statsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Real-time overview of incidents, SLA compliance, and service health
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={statsQuery.isFetching || recentQuery.isFetching}
        >
          <RefreshCw
            className={`h-4 w-4 ${statsQuery.isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      <KpiCards stats={stats} />
      <IncidentCharts stats={stats} />

      <div className="grid gap-4 lg:grid-cols-3">
        <ServiceHealthCard servicesByStatus={stats.servicesByStatus} />
        <div className="lg:col-span-2">
          <RecentIncidentsCard incidents={recentQuery.data?.content ?? []} />
        </div>
      </div>
    </div>
  );
}
