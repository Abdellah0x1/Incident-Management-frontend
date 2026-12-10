import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Clock,
  FileText,
  LayoutDashboard,
  Server,
  Shield,
  Users,
  UserCog,
} from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { Role } from '@/features/auth/types/auth.types';
import { cn } from '@/shared/utils/cn';

interface NavItem {
  to: string;
  label: string;
  icon: typeof AlertTriangle;
  roles?: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/sla-rules', label: 'SLA Rules', icon: Clock },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/audit', label: 'Audit Logs', icon: FileText, roles: ['INCIDENT_MANAGER', 'ADMIN'] },
  { to: '/users', label: 'Users', icon: UserCog },
  { to: '/profile', label: 'Profile', icon: Shield },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();

  return (
    <aside className="flex h-full w-60 flex-col border-r bg-card">
      <div className="border-b px-5 py-4">
        <span className="text-base font-bold text-foreground">Incident Platform</span>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role))).map(
          ({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          )
        )}
      </nav>
    </aside>
  );
}
