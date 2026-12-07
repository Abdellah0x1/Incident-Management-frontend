import { useRef, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileIcon, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Pagination } from '@/shared/components/Pagination';
import { useAuth } from '@/features/auth/context/AuthContext';
import { incidentsApi } from '../api/incidentsApi';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentSection({ incidentId }: { incidentId: number }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [page, setPage] = useState(0);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['incidents', incidentId, 'attachments', page],
    queryFn: () => incidentsApi.getAttachments(incidentId, { page, size: 10 }),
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

  const deleteMutation = useMutation({
    mutationFn: (attachmentId: number) =>
      incidentsApi.deleteAttachment(incidentId, attachmentId),
    onSuccess: () => {
      toast.success('Attachment deleted');
      setDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId, 'attachments'] });
      void queryClient.invalidateQueries({ queryKey: ['incidents', incidentId] });
    },
    onError: () => {
      toast.error('Failed to delete attachment');
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadMutation.mutate(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-lg border border-dashed p-4">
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
      </div>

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
            const canDelete = user && (user.id === a.uploadedBy.id || user.role === 'ADMIN');
            const downloadHref = `${import.meta.env.VITE_API_BASE_URL ?? ''}${a.downloadUrl}`;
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
                  <Button variant="ghost" size="icon" asChild>
                    <a href={downloadHref} download={a.fileName} aria-label="Download">
                      <Download className="h-4 w-4" />
                    </a>
                  </Button>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteId(a.id)}
                    >
                      <Trash2 className="h-4 w-4" />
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

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete attachment?"
        description="The file will be permanently removed from object storage."
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteId !== null) deleteMutation.mutate(deleteId);
        }}
      />
    </div>
  );
}
