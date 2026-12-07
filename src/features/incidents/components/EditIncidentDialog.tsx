import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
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
import type { IncidentResponse, IncidentSeverity } from '../types/incident.types';
import { servicesApi } from '@/features/services/api/servicesApi';

interface EditIncidentDialogProps {
  incident: IncidentResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NONE = '__none__';

export function EditIncidentDialog({
  incident,
  open,
  onOpenChange,
}: EditIncidentDialogProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(incident.title);
  const [description, setDescription] = useState(incident.description);
  const [severity, setSeverity] = useState<IncidentSeverity>(incident.severity);
  const [serviceId, setServiceId] = useState<string>(
    incident.serviceId ? String(incident.serviceId) : NONE
  );

  useEffect(() => {
    setTitle(incident.title);
    setDescription(incident.description);
    setSeverity(incident.severity);
    setServiceId(incident.serviceId ? String(incident.serviceId) : NONE);
  }, [incident, open]);

  const { data: servicesPage } = useQuery({
    queryKey: ['services', 'all'],
    queryFn: () => servicesApi.getAll({ page: 0, size: 100 }),
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: (payload: Parameters<typeof incidentsApi.update>[1]) =>
      incidentsApi.update(incident.id, payload),
    onSuccess: () => {
      toast.success('Incident updated');
      void queryClient.invalidateQueries({ queryKey: ['incidents', incident.id] });
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: () => {
      toast.error('Failed to update incident');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      title: title.trim(),
      description: description.trim(),
      severity,
      serviceId: serviceId !== NONE ? Number(serviceId) : null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Incident #{incident.id}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-desc">Description</Label>
            <Textarea
              id="edit-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              <Select value={serviceId} onValueChange={setServiceId}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {servicesPage?.content.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
