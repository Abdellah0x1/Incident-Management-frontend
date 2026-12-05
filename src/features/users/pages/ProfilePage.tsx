import { useAuth } from '@/features/auth/context/AuthContext';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
      <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-6 text-sm">
        <p>
          <span className="font-medium text-slate-600">Username:</span> {user?.username}
        </p>
        <p>
          <span className="font-medium text-slate-600">Email:</span> {user?.email}
        </p>
        <p>
          <span className="font-medium text-slate-600">Role:</span> {user?.role}
        </p>
      </div>
    </div>
  );
}
