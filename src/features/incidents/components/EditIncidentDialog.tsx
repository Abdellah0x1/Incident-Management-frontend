import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useIncidentChange } from '../api/useIncident';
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

interface EditIncidentDialogProps {
  incident: IncidentResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditIncidentDialog({
  incident,
  open,
  onOpenChange,
}: EditIncidentDialogProps) {
  const change = useIncidentChange(incident.id, () => onOpenChange(false));
  const [title, setTitle] = useState(incident.title);
  const [description, setDescription] = useState(incident.description ?? '');
  const [severity, setSeverity] = useState<IncidentSeverity>(incident.severity);

  const canChangeSeverity = incident.allowedActions?.includes('CHANGE_SEVERITY');
  const patch = {
    ...(title.trim() !== incident.title && { title: title.trim() }),
    ...(description !== (incident.description ?? '') && { description: description.trim() }),
    ...(canChangeSeverity && severity !== incident.severity && { severity }),
  };
  const mutation = useMutation({
    mutationFn: (payload: Parameters<typeof incidentsApi.update>[1]) =>
      incidentsApi.update(incident.id, payload),
    ...change,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim() && Object.keys(patch).length && !mutation.isPending) mutation.mutate(patch);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Incident #{incident.id}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              maxLength={200}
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
            {canChangeSeverity && <div className="space-y-1.5">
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
            </div>}

            <div className="space-y-1.5">
              <Label>Service</Label>
              <p className="text-sm">{incident.serviceTitle ?? "Unmapped"}</p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending || !title.trim() || !Object.keys(patch).length}>
              {mutation.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
