import type { Page } from '@playwright/test';

function paged<T>(rows: T[], params: URLSearchParams) {
  const page = Number(params.get('page') ?? 0);
  const size = Number(params.get('size') ?? 20);
  return {
    content: rows.slice(page * size, (page + 1) * size),
    totalPages: Math.ceil(rows.length / size), page, size, totalElements: rows.length,
    last: (page + 1) * size >= rows.length,
  };
}

type Actor = 'lead' | 'admin' | 'legacy' | 'beforeOwnership';

export async function installApi(page: Page, actor: Actor) {
  const changes: { path: string; method: string; body: unknown }[] = [];
  const reads: string[] = [];
  const person = (id: number, username: string) => ({
    id, username, email: `${username}@example.test`, accountState: 'ACTIVE', platformRole: 'USER',
    role: 'VIEWER', createdAt: '2026-01-01',
  });
  const me = actor === 'lead' ? {
    ...person(102, 'dual'), role: 'INCIDENT_MANAGER',
    memberships: [
      { teamId: 201, teamName: 'Payments', teamRole: 'TEAM_LEAD' },
      { teamId: 202, teamName: 'Orders', teamRole: 'OBSERVER' },
    ],
  } : actor === 'legacy' ? { ...person(103, 'operator'), role: 'ADMIN', platformRole: undefined }
    : { ...person(103, 'operator'), platformRole: 'ADMIN', memberships: [] };
  const users = Array.from({ length: 112 }, (_, i) => person(1000 + i, `employee${i}`));
  const members = [
    { ...person(102, 'dual'), teamRole: 'TEAM_LEAD' },
    { ...person(101, 'employee'), teamRole: 'OBSERVER' },
    { ...person(106, 'peer'), teamRole: 'TEAM_LEAD' },
    { ...person(107, 'retired'), teamRole: 'RESPONDER', accountState: 'INACTIVE' },
  ];
  const teams = ['Payments', 'Orders', 'Infrastructure', 'Empty',
    ...Array.from({ length: 101 }, (_, i) => `Group ${i}`), 'Remote'].map((name, i) => ({
    id: 201 + i, name, memberCount: i === 0 ? members.length : 0,
  }));
  const services = [
    { id: 301, title: 'Checkout', description: 'Payments', status: 'DEGRADED',
      ownerTeamId: 201 as number | null, supportingTeamIds: [202, 203] },
    { id: 302, title: 'Legacy', description: 'Unassigned', status: 'OPERATIONAL',
      ownerTeamId: null as number | null, supportingTeamIds: [] as number[] },
  ];
  const beforeOwnership = actor === 'legacy' || actor === 'beforeOwnership';
  await page.route('/api/**', async (route) => {
    const request = route.request();
    const { pathname: path, searchParams, search } = new URL(request.url());
    const method = request.method();
    const ok = (json: unknown, status = 200) => route.fulfill({ status, json });
    const q = searchParams.get('q') ?? '';
    if (method !== 'GET') {
      const body = request.postData() ? request.postDataJSON() : undefined;
      changes.push({ path, method, body });
      if (path === '/api/teams/204' && method === 'DELETE') {
        return ok({ code: 'TEAM_REFERENCED_BY_SERVICE' }, 409);
      }
      const link = path.match(/^\/api\/teams\/201\/members\/(\d+)$/);
      if (link) {
        const id = Number(link[1]);
        const existing = members.findIndex((m) => m.id === id);
        if (method === 'DELETE') members.splice(existing, 1);
        else if (existing >= 0) members[existing].teamRole = body.teamRole;
        else members.push({ ...users.find((u) => u.id === id)!, teamRole: body.teamRole });
        return ok({ id });
      }
      const service = services.find((s) => path === `/api/services/${s.id}/ownership`);
      if (service) return ok(Object.assign(service, body));
      if (path === '/api/services' && method === 'POST') {
        const created = { id: 303, status: 'OPERATIONAL', ...body };
        services.push(created);
        return ok(created, 201);
      }
      return ok({}, 403);
    }
    reads.push(path + search);
    if (path === '/api/users/me') return ok(me);
    if (path === '/api/users') return ok(paged(users.filter((u) => u.username.includes(q)), searchParams));
    if (path === '/api/teams') return ok(paged(teams, searchParams));
    if (path === '/api/teams/201/members') {
      return ok(paged(members.filter((m) => m.username.includes(q)), searchParams));
    }
    const team = teams.find((t) => path === `/api/teams/${t.id}`);
    if (team) return ok({ ...team, members: team.id === 201 ? members : [] });
    if (path === '/api/services/unmapped') {
      return beforeOwnership ? ok({}, 404) : ok(paged(services.filter((s) => !s.ownerTeamId), searchParams));
    }
    if (path === '/api/services') return ok(paged(beforeOwnership
      ? services.map(({ id, title, description, status }) => ({ id, title, description, status }))
      : services, searchParams));
    if (path === '/api/notifications/unread-count') return ok(0);
    if (path.startsWith('/api/notifications')) return ok(paged([], searchParams));
    return ok({}, 404);
  });
  return { reads, changes, me };
}
