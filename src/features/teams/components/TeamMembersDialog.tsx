import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserMinus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RoleGuard } from '@/shared/components/RoleGuard';
import { usersApi } from '@/features/users/api/usersApi';
import { teamsApi } from '../api/teamsApi';

interface TeamMembersDialogProps {
  teamId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TeamMembersDialog({ teamId, open, onOpenChange }: TeamMembersDialogProps) {
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string>('');

  const teamQuery = useQuery({
    queryKey: ['teams', teamId],
    queryFn: () => teamsApi.getById(teamId!),
    enabled: open && teamId !== null,
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => usersApi.getAll({ page: 0, size: 100 }),
    enabled: open,
  });

  const addMutation = useMutation({
    mutationFn: (userId: number) => teamsApi.addMember(teamId!, userId),
    onSuccess: () => {
      toast.success('Member added');
      setSelectedUserId('');
      void queryClient.invalidateQueries({ queryKey: ['teams', teamId] });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: () => {
      toast.error('Failed to add member');
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: number) => teamsApi.removeMember(teamId!, userId),
    onSuccess: () => {
      toast.success('Member removed');
      void queryClient.invalidateQueries({ queryKey: ['teams', teamId] });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: () => {
      toast.error('Failed to remove member');
    },
  });

  const team = teamQuery.data;
  const memberIds = new Set(team?.members.map((m) => m.id) ?? []);
  const availableUsers = usersQuery.data?.content.filter((u) => !memberIds.has(u.id)) ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{team ? `${team.name} — Members` : 'Team Members'}</DialogTitle>
          <DialogDescription>
            {team?.description || 'View and manage team membership.'}
          </DialogDescription>
        </DialogHeader>

        <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
          <div className="flex items-center gap-2">
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a user to add..." />
              </SelectTrigger>
              <SelectContent>
                {availableUsers.length === 0 ? (
                  <div className="px-2 py-1.5 text-xs text-muted-foreground">
                    All users are already members
                  </div>
                ) : (
                  availableUsers.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.username} ({u.email})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              disabled={!selectedUserId || addMutation.isPending}
              onClick={() => addMutation.mutate(Number(selectedUserId))}
            >
              <UserPlus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </RoleGuard>

        {teamQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !team || team.members.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No members in this team yet.
          </p>
        ) : (
          <ul className="max-h-64 divide-y overflow-y-auto rounded-md border">
            {team.members.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">{member.username}</p>
                  <p className="text-xs text-muted-foreground">{member.email}</p>
                </div>
                <RoleGuard allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(member.id)}
                    aria-label={`Remove ${member.username}`}
                  >
                    <UserMinus className="h-4 w-4" />
                  </Button>
                </RoleGuard>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
