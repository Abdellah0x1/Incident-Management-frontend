import { test as base, expect, type Page } from '@playwright/test';

export const publicActions = ['READ_SUMMARY', 'READ_DESCRIPTION', 'READ_SERVICES', 'READ_PUBLIC_TIMELINE'];
export const responder = [...publicActions, 'READ_COMMENTS', 'READ_ATTACHMENTS', 'READ_AUDIT',
  'DOWNLOAD_ATTACHMENT', 'EDIT', 'CHANGE_SEVERITY', 'ASSIGN', 'COMMENT', 'UPLOAD_ATTACHMENT', 'RESOLVE'];

export function paged<T>(content: T[]) {
  return { content, page: 0, totalPages: 1, totalElements: content.length, size: 20, last: true };
}

export function incident(id: number, allowedActions?: string[]) {
  return {
    id, title: id === 401 ? 'Checkout timeout' : 'Order queue', description: 'Customers cannot check out',
    status: 'INVESTIGATING', severity: 'HIGH', createdBy: { id: 102, username: 'Yasmine' },
    serviceId: id - 100, serviceTitle: id === 401 ? 'Payment API' : 'Order API',
    assignedTo: null, createdAt: '2026-12-12T09:00:00', sla: null, allowedActions,
    investigation: allowedActions?.includes('READ_COMMENTS') ? { commentCount: 0 } : undefined,
  };
}

async function install(page: Page) {
  const state = {
    me: { id: 102, username: 'Yasmine', role: 'INCIDENT_MANAGER', platformRole: 'USER',
      memberships: [{ teamId: 201, teamRole: 'TEAM_LEAD' }, { teamId: 202, teamRole: 'OBSERVER' }] },
    actions: [...responder, 'CLOSE'] as string[] | undefined,
    requests: [] as string[],
    unexpected: [] as string[],
  };
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.slice(4);
    const key = request.method() + ' ' + path;
    state.requests.push(key);
    const send = (json: unknown) => route.fulfill({ json });
    switch (key) {
      case 'GET /users/me': return send(state.me);
      case 'GET /notifications/unread-count': return send({ unreadCount: 0 });
      case 'GET /incidents/401': return send(incident(401, state.actions));
      case 'GET /incidents/402': return send(incident(402, publicActions));
      case 'GET /incidents/401/sla':
      case 'GET /incidents/402/sla': return send(null);
      case 'GET /incidents/401/timeline':
      case 'GET /incidents/402/timeline': return send(paged([{ type: 'CREATED', timestamp: '2026-12-12T09:00:00' }]));
      case 'GET /incidents': return send(paged([incident(401), incident(402)]));
      case 'GET /services':
      case 'GET /teams':
      case 'GET /incidents/creation-services': return send(paged([]));
      default:
        state.unexpected.push(key);
        return route.fulfill({ status: 403, json: {} });
    }
  });
  return state;
}

export const test = base.extend<{ api: Awaited<ReturnType<typeof install>> }>({
  api: async ({ page }, use) => {
    const state = await install(page);
    await use(state);
    expect(state.unexpected).toEqual([]);
  },
});
export { expect };
