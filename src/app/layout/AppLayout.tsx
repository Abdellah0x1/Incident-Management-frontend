import { Outlet, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, LogOut } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useAuth } from '@/features/auth/context/AuthContext';
import { notificationsApi } from '@/features/notifications/api/notificationsApi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function AppLayout() {
  const { user, logout } = useAuth();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: notificationsApi.getUnreadCount,
    refetchInterval: 30_000,
    enabled: Boolean(user),
  });

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-card px-6 py-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Signed in as</span>
            <span className="font-semibold text-foreground">{user?.username}</span>
            <Badge variant="secondary">{user?.role}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="relative">
              <Link to="/notifications" aria-label="Notifications">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                    {unreadCount}
                  </span>
                )}
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => void logout()}>
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
