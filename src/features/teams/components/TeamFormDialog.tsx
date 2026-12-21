import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useRefreshAccess } from '@/features/auth/useRefreshAccess';
import { teamsApi } from '../api/teamsApi';
import type { TeamSummaryResponse } from '../types/team.types';

interface TeamFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team?: TeamSummaryResponse | null;
}

export function TeamFormDialog({ open, onOpenChange, team }: TeamFormDialogProps) {
  const refreshAccess = useRefreshAccess();
  const isEditing = Boolean(team);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    setName(team?.name ?? '');
    setDescription(team?.description ?? '');
  }, [team, open]);

  const mutation = useMutation({
    mutationFn: () =>
      isEditing && team
        ? teamsApi.update(team.id, { name: name.trim(), description: description.trim() })
        : teamsApi.create({ name: name.trim(), description: description.trim() || undefined }),
    onSuccess: () => {
      toast.success(isEditing ? 'Team updated' : 'Team created');
      onOpenChange(false);
    },
    onSettled: refreshAccess,
    onError: () => {
      toast.error(isEditing ? 'Failed to update team' : 'Failed to create team');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit Team: ${team?.name}` : 'Create Team'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the team name or description.'
              : 'Create a new response team to organize engineers.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="team-name">Name</Label>
            <Input
              id="team-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Platform SRE"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="team-desc">Description</Label>
            <Textarea
              id="team-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description of responsibilities..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : isEditing ? 'Save changes' : 'Create Team'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
