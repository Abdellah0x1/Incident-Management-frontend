import { teamRoleLabels } from '../types/user.types';
import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/features/auth/context/AuthContext';
import { usersApi } from '../api/usersApi';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [username, setUsername] = useState(user?.username ?? '');

  useEffect(() => {
    setUsername(user?.username ?? '');
  }, [user]);

  const mutation = useMutation({
    mutationFn: (nextUsername: string) => usersApi.updateMe({ username: nextUsername }),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Profile updated');
    },
    onError: () => {
      toast.error('Could not update username');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    mutation.mutate(username.trim());
  };

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">Manage your account settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account Details</CardTitle>
          <CardDescription>
            Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-username">Username</Label>
              <Input
                id="profile-username"
                required
                minLength={2}
                maxLength={50}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={user?.email ?? ''} disabled />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Platform role</span>
                <Badge variant="secondary">{user?.platformRole ?? 'Unavailable'}</Badge>
              </div>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Team memberships</CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(user?.memberships) ? (
            <p className="text-sm text-muted-foreground">Memberships are unavailable on this API.</p>
          ) : user.memberships.length === 0 ? (
            <p className="text-sm text-muted-foreground">You have no team memberships.</p>
          ) : (
            <ul className="divide-y">
              {user.memberships.map((m) => (
                <li key={m.teamId} className="flex items-center justify-between gap-3 py-2 text-sm">
                  {m.teamName}
                  <Badge variant="outline">{teamRoleLabels[m.teamRole]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
