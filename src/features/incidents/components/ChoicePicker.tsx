import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/features/auth/context/AuthContext';
import { servicesApi } from '@/features/services/api/servicesApi';
import { usersApi } from '@/features/users/api/usersApi';
import { incidentsApi } from '../api/incidentsApi';
import type { AssigneeChoice, ServiceChoice } from '../types/incident.types';

export type Choice = ServiceChoice | AssigneeChoice;

type Source =
  | { kind: 'catalog' | 'directory' | 'creation' }
  | { kind: 'service' | 'incident'; id: number };

function options(source: Source, q: string, page: number, signal: AbortSignal) {
  const params = { page, size: 10, q };
  switch (source.kind) {
    case 'creation': return incidentsApi.creationServices(params, signal);
    case 'incident': return incidentsApi.assignees(source.id, params, signal);
    case 'service': return incidentsApi.creationAssignees(source.id, params, signal);
    case 'directory': return usersApi.getAll(params, signal);
    case 'catalog': return servicesApi.getAll({ page, size: 10 }, signal);
  }
}

function name(choice: Choice) {
  return 'title' in choice ? choice.title : choice.username;
}

interface PickerProps {
  label: string;
  value: Choice | null;
  source: Source;
  empty?: string;
  disabled?: boolean;
  onChange: (value: Choice | null) => void;
}

export function ChoicePicker({ label, value, source, empty, disabled, onChange }: PickerProps) {
  const { accessKey } = useAuth();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['incidents', 'choices', accessKey, source, q.trim(), page],
    queryFn: async ({ signal }) => {
      const result = await options(source, q.trim(), page, signal);
      return { items: result.content as Choice[], last: result.last };
    },
    enabled: open && !disabled,
    retry: false,
    gcTime: 0,
    staleTime: 0,
  });

  const choose = (choice: Choice | null) => {
    setOpen(false);
    onChange(choice);
  };
  const caption = value ? name(value) : empty ?? 'Choose service';

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); setQ(''); setPage(0); }}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" aria-label={label + ': ' + caption} disabled={disabled}
          className="w-full min-w-0 justify-between font-normal">
          <span className="truncate">{caption}</span><ChevronsUpDown className="size-4 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label={label} align="start" collisionPadding={12}
        className="max-h-[min(24rem,var(--radix-popover-content-available-height))] max-w-[calc(100vw-2rem)] space-y-2 overflow-auto p-2">
        {source.kind !== 'catalog' && (
          <Input type="search" aria-label={'Search ' + label} placeholder={'Search ' + label.toLowerCase()}
            value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
        )}
        {empty && <Button type="button" variant="ghost" className="w-full justify-start"
          onClick={() => choose(null)}>{empty}</Button>}
        {isFetching ? <p role="status">Loading…</p> : isError ?
          <Button type="button" variant="outline" onClick={() => void refetch()}>Retry lookup</Button> :
          data?.items.length ? data.items.map((item) => (
            <Button key={item.id} type="button" variant="ghost" className="w-full justify-start"
              onClick={() => choose(item)}><span className="truncate">{name(item)}</span></Button>
          )) : <p className="p-2 text-sm text-muted-foreground">No matches</p>}
        {(page > 0 || data?.last === false) && (
          <div className="flex items-center justify-between">
            <Button type="button" size="sm" variant="outline" disabled={!page || isFetching}
              onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-xs">Page {page + 1}</span>
            <Button type="button" size="sm" variant="outline" disabled={!data || data.last || isFetching}
              onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
