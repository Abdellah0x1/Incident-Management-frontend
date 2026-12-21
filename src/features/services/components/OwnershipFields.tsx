import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/shared/components/Pagination';

export interface OwnershipDraft {
  ownerTeamId: number | null;
  supportingTeamIds: number[];
}

interface Props {
  teams: Map<number, string>;
  value: OwnershipDraft;
  onChange: (value: OwnershipDraft) => void;
}

export function OwnershipFields({ teams, value, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const { ownerTeamId, supportingTeamIds } = value;
  const matches = Array.from(teams).filter(([, name]) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const pageSize = 5;
  const nameOf = (id: number) => teams.get(id) ?? `Team #${id}`;

  function toggleSupport(id: number) {
    onChange({
      ownerTeamId,
      supportingTeamIds: supportingTeamIds.includes(id)
        ? supportingTeamIds.filter((item) => item !== id)
        : [...supportingTeamIds, id],
    });
  }

  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-sm font-semibold">Service ownership</legend>
      <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 text-muted-foreground">Owner</span>
          <strong className="break-all">{ownerTeamId ? nameOf(ownerTeamId) : 'Choose one team'}</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 text-muted-foreground">Supporters</span>
          {!supportingTeamIds.length && <span>None</span>}
          {supportingTeamIds.map((id) => (
            <button key={id} type="button" aria-label={`Remove supporter ${nameOf(id)}`}
              className="inline-flex max-w-full items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs hover:bg-muted"
              onClick={() => toggleSupport(id)}>
              <span className="truncate">{nameOf(id)}</span><X className="size-3 shrink-0" />
            </button>
          ))}
        </div>
      </div>
      <Input value={query} aria-label="Search teams" placeholder="Search teams"
        onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
      <ul className="divide-y">
        {matches.length === 0 && <li className="py-2 text-sm text-muted-foreground">No matching teams.</li>}
        {matches.slice(page * pageSize, (page + 1) * pageSize).map(([id, name]) => {
          const owner = ownerTeamId === id;
          const support = supportingTeamIds.includes(id);
          return (
            <li key={id} className="flex items-center gap-2 py-1.5">
              <span className="min-w-0 flex-1 truncate text-sm" title={name}>{name}</span>
              <Button type="button" size="sm" variant={owner ? 'default' : 'outline'}
                aria-label={`Set ${name} as owner`} aria-pressed={owner}
                onClick={() => onChange({
                  ownerTeamId: id,
                  supportingTeamIds: supportingTeamIds.filter((other) => other !== id),
                })}>
                {owner && <Check className="size-3" />} Owner
              </Button>
              <Button type="button" size="sm" variant={support ? 'secondary' : 'outline'}
                aria-label={`Toggle ${name} support`} disabled={owner} aria-pressed={support}
                onClick={() => toggleSupport(id)}>
                {support && <Check className="size-3" />} Support
              </Button>
            </li>
          );
        })}
      </ul>
      <Pagination page={page} totalPages={Math.ceil(matches.length / pageSize)}
        totalElements={matches.length} onPageChange={setPage} />
    </fieldset>
  );
}
