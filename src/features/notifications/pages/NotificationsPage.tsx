import { useAuth } from '@/features/auth/context/AuthContext';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/shared/components/Pagination';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { notificationsApi } from '../api/notificationsApi';

export function NotificationsPage() {
  const [page, setPage] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { accessKey } = useAuth();
  const queryClient = useQueryClient();

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['notifications', accessKey, page, unreadOnly],
    gcTime: 0, staleTime: 0, retry: false,
    queryFn: ({ signal }) => notificationsApi.getMine(unreadOnly, { page, size: 20 }, signal),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => {
      toast.success('All notifications marked as read');
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => {
      toast.error('Failed to mark notifications as read');
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Incident assignments, status changes, comments, and SLA alerts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={unreadOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setUnreadOnly((v) => !v);
              setPage(0);
            }}
          >
            {unreadOnly ? 'Showing Unread' : 'Unread Only'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        </div>
      </div>

      {isFetching ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load notifications." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
        />
      ) : (
        <Card>
          <ul className="divide-y">
            {data.content.map((n) => (
              <li
                key={n.id}
                className={`flex items-start justify-between gap-4 p-4 text-sm ${
                  n.read ? 'bg-card' : 'bg-primary/5'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">
                      {n.type}
                    </Badge>
                    {n.incidentId ? (
                      <Link
                        to={`/incidents/${n.incidentId}`}
                        className="font-semibold text-foreground hover:underline"
                      >
                        {n.title}
                      </Link>
                    ) : (
                      <span className="font-semibold text-foreground">{n.title}</span>
                    )}
                  </div>
                  <p className="text-muted-foreground">{n.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>

                {!n.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markReadMutation.mutate(n.id)}
                    disabled={markReadMutation.isPending}
                  >
                    <Check className="h-4 w-4" />
                    Mark read
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
