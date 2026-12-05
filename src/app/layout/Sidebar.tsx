import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Clock,
  FileText,
  Server,
  Shield,
  Users,
  UserCog,
} from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { Role } from '@/features/auth/types/auth.types';

interface NavItem {
  to: string;
  label: string;
  icon: typeof AlertTriangle;
  roles?: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/sla-rules', label: 'SLA Rules', icon: Clock },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/audit', label: 'Audit Logs', icon: FileText, roles: ['INCIDENT_MANAGER', 'ADMIN'] },
  { to: '/users', label: 'Users', icon: UserCog },
  { to: '/profile', label: 'Profile', icon: Shield },
];

export function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="flex w-60 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-4">
        <span className="text-base font-bold text-slate-900">Incident Platform</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role))).map(
          ({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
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
