import { ErrorState } from '@/shared/components/ErrorState';
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/shared/components/Pagination';
import { useAuth } from '@/features/auth/context/AuthContext';
import { incidentsApi } from '../api/incidentsApi';

export function CommentSection({ incidentId, canComment }: { incidentId: number; canComment: boolean }) {
  const { accessKey } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [content, setContent] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['incidents', incidentId, 'comments', accessKey, page],
    gcTime: 0,
    staleTime: 0,
    queryFn: ({ signal }) => incidentsApi.getComments(incidentId, { page, size: 10 }, signal),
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    addMutation.mutate(content.trim());
  };

  if (isError) return <ErrorState message="Could not load this section." onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      {canComment && <form onSubmit={handleSubmit} className="space-y-2">
        <Textarea
          aria-label="Investigation note"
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
      </form>}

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
            return (
              <div key={c.id} className="rounded-lg border bg-card p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{c.author.username}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-foreground">{c.content}</p>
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
    </div>
  );
}
