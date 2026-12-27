import { saveDownload } from '@/shared/utils/saveDownload';
import { ErrorState } from '@/shared/components/ErrorState';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileIcon, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/shared/components/Pagination';
import { useAuth } from '@/features/auth/context/AuthContext';
import { incidentsApi } from '../api/incidentsApi';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentSection({ incidentId, canUpload, canDownload }: {
  incidentId: number; canUpload: boolean; canDownload: boolean;
}) {
  const { accessKey } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['incidents', incidentId, 'attachments', accessKey, page],
    gcTime: 0,
    staleTime: 0,
    queryFn: ({ signal }) => incidentsApi.getAttachments(incidentId, { page, size: 10 }, signal),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => incidentsApi.uploadAttachment(incidentId, file),
    onSuccess: () => {
      toast.success('File uploaded');
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId, 'attachments'] });
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId] });
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    onError: () => {
      toast.error('Failed to upload file (max 10MB)');
    },
  });

  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), [canDownload]);

  async function download(id: number, name: string) {
    if (!canDownload || pending.current) return;
    const abort = new AbortController();
    pending.current = abort;
    try {
      const blob = await incidentsApi.download(incidentId, id, abort.signal);
      if (!abort.signal.aborted) saveDownload(blob, name);
    } catch {
      if (!abort.signal.aborted) {
        toast.error('File unavailable. Refreshing attachments.');
        void refetch();
      }
    } finally {
      pending.current = null;
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadMutation.mutate(file);
  };

  if (isError) return <ErrorState message="Could not load this section." onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      {canUpload && <div className="flex items-center justify-between rounded-lg border border-dashed p-4">
        <div className="text-sm">
          <p className="font-medium">Upload attachment</p>
          <p className="text-xs text-muted-foreground">Logs, screenshots, or reports (max 10MB)</p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={uploadMutation.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            {uploadMutation.isPending ? 'Uploading...' : 'Choose File'}
          </Button>
        </div>
      </div>}

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : !data || data.content.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No attachments yet.</p>
      ) : (
        <div className="space-y-2">
          {data.content.map((a) => {
            return (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <FileIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(a.fileSize)} • Uploaded by {a.uploadedBy.username} •{' '}
                      {new Date(a.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {canDownload && (
                    <Button variant="ghost" size="icon" aria-label={`Download ${a.fileName}`}
                      onClick={() => void download(a.id, a.fileName)}>
                      <Download className="h-4 w-4" />
                    </Button>
                  )}
                </div>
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
