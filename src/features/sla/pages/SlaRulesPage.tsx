import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SeverityBadge } from '@/shared/components/SeverityBadge';
import { useAuth } from '@/features/auth/context/AuthContext';
import { isPlatformAdmin } from '@/features/auth/permissions';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { slaApi } from '../api/slaApi';
import type { SlaRuleResponse } from '../types/sla.types';
import { SlaRuleDialog } from '../components/SlaRuleDialog';

export function SlaRulesPage() {
  const admin = isPlatformAdmin(useAuth().user);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<SlaRuleResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SlaRuleResponse | null>(null);

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['sla-rules'],
    queryFn: slaApi.getAllRules,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => slaApi.deleteRule(id),
    onSuccess: () => {
      toast.success('SLA rule deleted');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['sla-rules'] });
    },
    onError: () => {
      toast.error('Failed to delete SLA rule');
    },
  });

  const openCreate = () => {
    setEditingRule(null);
    setDialogOpen(true);
  };

  const openEdit = (rule: SlaRuleResponse) => {
    setEditingRule(rule);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SLA Rules</h1>
          <p className="text-sm text-muted-foreground">
            Response and resolution targets per incident severity
          </p>
        </div>
        {admin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add / Update Rule
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load SLA rules." onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <EmptyState title="No SLA rules configured" />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Severity</TableHead>
                <TableHead>Response Target (min)</TableHead>
                <TableHead>Resolution Target (min)</TableHead>
                <TableHead>Warning Threshold</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell>
                    <SeverityBadge severity={rule.severity} />
                  </TableCell>
                  <TableCell className="font-medium">{rule.responseMinutes} min</TableCell>
                  <TableCell className="font-medium">{rule.resolutionMinutes} min</TableCell>
                  <TableCell>{rule.warningPercent}%</TableCell>
                  <TableCell className="text-right">
                    {admin && (
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(rule)}
                          aria-label={`Edit ${rule.severity}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(rule)}
                          aria-label={`Delete ${rule.severity}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <SlaRuleDialog open={dialogOpen} onOpenChange={setDialogOpen} rule={editingRule} />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete SLA rule for ${deleteTarget?.severity}?`}
        description="New incidents with this severity will not have an SLA policy until re-added."
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
