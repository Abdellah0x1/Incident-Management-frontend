import { useEffect, useState, type FormEvent } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { IncidentSeverity } from '@/features/incidents/types/incident.types';
import { slaApi } from '../api/slaApi';
import type { SlaRuleResponse } from '../types/sla.types';

interface SlaRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule?: SlaRuleResponse | null;
}

export function SlaRuleDialog({ open, onOpenChange, rule }: SlaRuleDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(rule);
  const [severity, setSeverity] = useState<IncidentSeverity>('CRITICAL');
  const [responseMinutes, setResponseMinutes] = useState('15');
  const [resolutionMinutes, setResolutionMinutes] = useState('60');
  const [warningPercent, setWarningPercent] = useState('75');

  useEffect(() => {
    setSeverity(rule?.severity ?? 'CRITICAL');
    setResponseMinutes(String(rule?.responseMinutes ?? 15));
    setResolutionMinutes(String(rule?.resolutionMinutes ?? 60));
    setWarningPercent(String(rule?.warningPercent ?? 75));
  }, [rule, open]);

  const mutation = useMutation({
    mutationFn: () =>
      slaApi.upsertRule({
        severity,
        responseMinutes: Number(responseMinutes),
        resolutionMinutes: Number(resolutionMinutes),
        warningPercent: Number(warningPercent),
      }),
    onSuccess: () => {
      toast.success(`SLA rule for ${severity} saved`);
      void queryClient.invalidateQueries({ queryKey: ['sla-rules'] });
      onOpenChange(false);
    },
    onError: () => {
      toast.error('Failed to save SLA rule');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit SLA Rule: ${rule?.severity}` : 'Upsert SLA Rule'}</DialogTitle>
          <DialogDescription>
            Configure response and resolution deadlines for a severity level.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Severity</Label>
            <Select
              value={severity}
              onValueChange={(v) => setSeverity(v as IncidentSeverity)}
              disabled={isEditing}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                <SelectItem value="HIGH">HIGH</SelectItem>
                <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                <SelectItem value="LOW">LOW</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sla-resp">Response (min)</Label>
              <Input
                id="sla-resp"
                type="number"
                min={1}
                required
                value={responseMinutes}
                onChange={(e) => setResponseMinutes(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sla-res">Resolution (min)</Label>
              <Input
                id="sla-res"
                type="number"
                min={1}
                required
                value={resolutionMinutes}
                onChange={(e) => setResolutionMinutes(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sla-warn">Warning (%)</Label>
              <Input
                id="sla-warn"
                type="number"
                min={1}
                max={99}
                required
                value={warningPercent}
                onChange={(e) => setWarningPercent(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : 'Save Rule'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
