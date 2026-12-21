import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/shared/components/Pagination';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { useAuth } from '@/features/auth/context/AuthContext';
import { isPlatformAdmin } from '@/features/auth/permissions';
import { useRefreshAccess } from '@/features/auth/useRefreshAccess';
import type { PlatformRole } from '../types/user.types';
import { usersApi } from '../api/usersApi';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const refreshAccess = useRefreshAccess();
  const [page, setPage] = useState(0);
  const isAdmin = isPlatformAdmin(currentUser);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['users', page],
    queryFn: () => usersApi.getAll({ page, size: 20 }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: PlatformRole }) =>
      usersApi.updatePlatformRole(id, role),
    onSuccess: (updated) => toast.success(`Updated ${updated.username}'s platform role`),
    onError: () => toast.error('Failed to update platform role'),
    onSettled: refreshAccess,
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground">
          User directory and role-based access management
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Failed to load users." onRetry={() => void refetch()} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Platform role</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-semibold">
                      {u.username}{' '}
                      {isSelf && (
                        <Badge variant="outline" className="ml-1 text-[10px]">
                          You
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      {isAdmin && u.platformRole ? (
                        <Select
                          value={u.platformRole}
                          disabled={isSelf || roleMutation.isPending}
                          onValueChange={(v) =>
                            roleMutation.mutate({ id: u.id, role: v as PlatformRole })
                          }
                        >
                          <SelectTrigger aria-label={`Platform role for ${u.username}`} className="w-44">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="USER">USER</SelectItem>
                            <SelectItem value="ADMIN">ADMIN</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="secondary">{u.platformRole ?? 'Unavailable'}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
