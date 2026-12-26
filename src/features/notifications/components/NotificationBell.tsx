import { useAuth } from '@/features/auth/context/AuthContext';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { notificationsApi } from '../api/notificationsApi';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { accessKey } = useAuth();
  const queryClient = useQueryClient();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', accessKey, 'unread-count'],
    queryFn: ({ signal }) => notificationsApi.getUnreadCount(signal),
    gcTime: 0, retry: false,
    refetchInterval: 30_000,
  });

  const { data: unreadPage, isFetching, isError } = useQuery({
    queryKey: ['notifications', accessKey, 'popover'],
    gcTime: 0, staleTime: 0, retry: false,
    queryFn: ({ signal }) => notificationsApi.getMine(true, { page: 0, size: 5 }, signal),
    enabled: open,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <span className="text-sm font-semibold">Unread Notifications</span>
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="text-xs font-medium text-primary hover:underline"
          >
            View all
          </Link>
        </div>

        {isFetching ? <p className="p-4">Loading…</p> : isError ? <p role="alert" className="p-4">Notifications unavailable.</p> :
          !unreadPage || unreadPage.content.length === 0 ? (
          <p className="p-4 text-center text-xs text-muted-foreground">You're all caught up!</p>
        ) : (
          <ul className="max-h-72 divide-y overflow-y-auto">
            {unreadPage.content.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-2 p-3 text-xs">
                <div className="min-w-0 flex-1">
                  {n.incidentId ? (
                    <Link
                      to={`/incidents/${n.incidentId}`}
                      onClick={() => setOpen(false)}
                      className="font-semibold text-foreground hover:underline"
                    >
                      {n.title}
                    </Link>
                  ) : (
                    <p className="font-semibold text-foreground">{n.title}</p>
                  )}
                  <p className="mt-0.5 text-muted-foreground">{n.message}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={() => markReadMutation.mutate(n.id)}
                  title="Mark as read"
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
