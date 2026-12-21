import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useRefreshAccess } from '@/features/auth/useRefreshAccess';
import { servicesApi } from '../api/servicesApi';
import type { ServiceResponse } from '../types/service.types';
import { OwnershipFields, type OwnershipDraft } from './OwnershipFields';

export type ServiceForm =
  | { mode: 'create' }
  | { mode: 'details' | 'ownership'; service: ServiceResponse };

interface Props {
  form: ServiceForm;
  teams: Map<number, string>;
  onClose: (saved?: boolean) => void;
}

export function ServiceFormDialog({ form, teams, onClose }: Props) {
  const queryClient = useQueryClient();
  const refreshAccess = useRefreshAccess();
  const service = form.mode === 'create' ? null : form.service;
  const [title, setTitle] = useState(service?.title ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [draft, setDraft] = useState<OwnershipDraft>({
    ownerTeamId: service?.ownerTeamId ?? null,
    supportingTeamIds: service?.supportingTeamIds ?? [],
  });
  const [error, setError] = useState('');
  const { ownerTeamId, supportingTeamIds } = draft;
  const valid = (form.mode === 'ownership' || !!(title.trim() && description.trim()))
    && (form.mode === 'details' || (ownerTeamId !== null && teams.has(ownerTeamId)
      && !supportingTeamIds.includes(ownerTeamId) && supportingTeamIds.every((id) => teams.has(id))));

  const mutation = useMutation({
    mutationFn: async () => {
      const details = { title: title.trim(), description: description.trim() };
      if (form.mode === 'details') return servicesApi.update(form.service.id, details);
      if (!ownerTeamId) throw new Error('An owner is required');
      const ownership = { ownerTeamId, supportingTeamIds };
      return form.mode === 'create'
        ? servicesApi.create({ ...details, ...ownership })
        : servicesApi.setOwnership(form.service.id, ownership);
    },
    onSuccess: () => {
      toast.success(form.mode === 'create' ? 'Service created' : 'Service updated');
      onClose(true);
    },
    onError: (cause) => {
      setError(isAxiosError(cause) && cause.response?.status === 403
        ? 'Your access has changed. Reopen this page to check permissions.'
        : 'Could not save. Check the service name and selected teams.');
    },
    onSettled: async () => {
      await Promise.all([refreshAccess(), queryClient.invalidateQueries({ queryKey: ['dashboard'] })]);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || mutation.isPending) return;
    setError('');
    mutation.mutate();
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {form.mode === 'create' ? 'Create service' : form.mode === 'ownership' ? 'Manage ownership' : 'Edit service'}
          </DialogTitle>
          <DialogDescription>
            {form.mode === 'details' ? 'Update the service name and description.'
              : form.mode === 'ownership' ? form.service.title : 'Choose one owner and any supporting teams.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {form.mode !== 'ownership' && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="svc-title">Title</Label>
                <Input id="svc-title" required maxLength={120} value={title}
                  onChange={(e) => setTitle(e.target.value)} placeholder="Payment API" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="svc-desc">Description</Label>
                <Textarea id="svc-desc" required rows={2} value={description}
                  onChange={(e) => setDescription(e.target.value)} placeholder="What does this service handle?" />
              </div>
            </>
          )}
          {form.mode !== 'details' && <OwnershipFields teams={teams} value={draft} onChange={setDraft} />}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onClose()}>Cancel</Button>
            <Button type="submit" disabled={!valid || mutation.isPending}>
              {mutation.isPending ? 'Saving…' : form.mode === 'create' ? 'Create service' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
