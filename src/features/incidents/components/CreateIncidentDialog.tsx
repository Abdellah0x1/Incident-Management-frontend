import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { incidentsApi } from '../api/incidentsApi';
import type { IncidentSeverity } from '../types/incident.types';
import { ChoicePicker, type Choice } from './ChoicePicker';
import { isAxiosError } from 'axios';
import { incidentError } from '../api/useIncident';

interface CreateIncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateIncidentDialog({ open, onOpenChange }: CreateIncidentDialogProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<IncidentSeverity>('MEDIUM');
  const [service, setService] = useState<Choice | null>(null);
  const [assignee, setAssignee] = useState<Choice | null>(null);

  const mutation = useMutation({
    mutationFn: incidentsApi.create,
    onSuccess: () => {
      toast.success('Incident created');
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setTitle('');
      setDescription('');
      setSeverity('MEDIUM');
      onOpenChange(false);
    },
    onError: (error) => {
      if (isAxiosError(error) && [404, 409].includes(error.response?.status ?? 0)) {
        setAssignee(null);
        void queryClient.invalidateQueries({ queryKey: ['incidents', 'creation-services'] });
        toast.error(incidentError(error));
      } else if (!isAxiosError(error) || error.response?.status !== 403) toast.error('Failed to create incident');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!service || !title.trim() || !description.trim() || mutation.isPending) return;
    mutation.mutate({
      title: title.trim(),
      description: description.trim(),
      severity,
      assignedToId: assignee?.id ?? null,
      serviceId: service.id,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Incident</DialogTitle>
          <DialogDescription>Choose a service your team supports. Assignment is optional.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="inc-title">Title</Label>
            <Input
              id="inc-title"
              maxLength={200}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Payment gateway 502 errors"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inc-desc">Description</Label>
            <Textarea
              id="inc-desc"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe impact, symptoms, and affected users..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select
                value={severity}
                onValueChange={(v) => setSeverity(v as IncidentSeverity)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">LOW</SelectItem>
                  <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                  <SelectItem value="HIGH">HIGH</SelectItem>
                  <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Service</Label>
              <ChoicePicker label="Service" value={service} source={{ kind: 'creation' }}
                onChange={(choice) => { setService(choice); setAssignee(null); }} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label>Assignee</Label>
              {service ? (
                <ChoicePicker key={service.id} label="Assignee" value={assignee} empty="Unassigned"
                  source={{ kind: 'service', id: service.id }} onChange={setAssignee} />
              ) : <p className="text-sm text-muted-foreground">Choose a service first</p>}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending || !service || !title.trim() || !description.trim()}>
              {mutation.isPending ? 'Creating...' : 'Create Incident'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
