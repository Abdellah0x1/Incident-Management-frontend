import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Pagination } from '@/shared/components/Pagination';
import { useAuth } from '@/features/auth/context/AuthContext';
import { incidentsApi } from '../api/incidentsApi';

export function CommentSection({ incidentId }: { incidentId: number }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [content, setContent] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['incidents', incidentId, 'comments', page],
    queryFn: () => incidentsApi.getComments(incidentId, { page, size: 10 }),
  });

  const addMutation = useMutation({
    mutationFn: (text: string) => incidentsApi.addComment(incidentId, { content: text }),
    onSuccess: () => {
      toast.success('Comment added');
      setContent('');
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId, 'comments'] });
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId] });
    },
    onError: () => {
      toast.error('Failed to add comment');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: number) => incidentsApi.deleteComment(incidentId, commentId),
    onSuccess: () => {
      toast.success('Comment deleted');
      setDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId, 'comments'] });
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId] });
    },
    onError: () => {
      toast.error('Failed to delete comment');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    addMutation.mutate(content.trim());
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-2">
        <Textarea
          rows={3}
          required
          maxLength={1000}
          placeholder="Add an update or investigation note..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={addMutation.isPending}>
            {addMutation.isPending ? 'Posting...' : 'Post Comment'}
          </Button>
        </div>
      </form>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : !data || data.content.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {data.content.map((c) => {
            const canDelete = user && (user.id === c.author.id || user.role === 'ADMIN');
            return (
              <div key={c.id} className="rounded-lg border bg-card p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{c.author.username}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteId(c.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-foreground">{c.content}</p>
              </div>
            );
          })}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onPageChange={setPage}
          />
        </div>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete comment?"
        description="This action cannot be undone."
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteId !== null) deleteMutation.mutate(deleteId);
        }}
      />
    </div>
  );
}
