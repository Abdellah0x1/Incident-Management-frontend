import { useState, type FormEvent } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useAuth } from '@/features/auth/context/AuthContext';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AppLayout() {
  const { user, logout, accessKey } = useAuth();
  const navigate = useNavigate();
  const [quickSearch, setQuickSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = (user?.username ?? 'U').slice(0, 2).toUpperCase();

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    navigate(q ? `/incidents?q=${encodeURIComponent(q)}` : '/incidents');
  };

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-background">
      {/* Desktop sticky sidebar */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex">
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b bg-card px-6 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <form onSubmit={handleQuickSearch} className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Quick search incidents..."
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                className="w-64 pl-8"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell key={accessKey} />

            <div className="flex items-center gap-2 rounded-full border bg-background py-1 pl-1 pr-3 text-sm">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {initials}
              </span>
              <span className="hidden font-medium text-foreground sm:inline">
                {user?.username}
              </span>
              <Badge variant="secondary" className="text-[10px]">
                {user?.platformRole ? `Platform · ${user.platformRole}` : user?.role}
              </Badge>
            </div>

            <Button variant="outline" size="sm" onClick={() => void logout()}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
