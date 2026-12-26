import { test, expect, incident, publicActions, responder, paged } from './fixture';

test('public incidents omit investigation counts and account emails', () => {
  const detail = JSON.parse(JSON.stringify(incident(402, publicActions)));
  expect(detail.investigation).toBeUndefined();
  expect(detail.createdBy).toEqual({ id: 102, username: 'Yasmine' });
});

test('logout removes the workspace even when the server cannot end the session', async ({ page, api }) => {
  await page.route('**/api/auth/logout', (route) => route.fulfill({ status: 503 }));
  await page.goto('/incidents');
  await expect(page.getByText('Checkout timeout')).toBeVisible();
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/login$/);
  await expect(page.getByText(/Local data cleared/)).toBeVisible();
  expect(api.requests).toContain('GET /users/me');
});

test('an unrelated lead sees only the public timeline on a direct link', async ({ page, api }) => {
  await page.goto('/incidents/402');
  await expect(page.getByText('Incident created')).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Edit|Close|Delete/ })).toHaveCount(0);
  expect(api.requests).toContain('GET /incidents/402/timeline');
});

test('counts are optional and reading a comment does not grant permission to write', async ({ page, api }) => {
  api.actions = [...publicActions, 'READ_COMMENTS', 'READ_ATTACHMENTS'];
  await page.route('**/api/incidents/401/comments?*', route => route.fulfill({
    json: { content: [{ id: 1, author: { username: 'Samir' }, content: 'Internal note' }], totalPages: 1 },
  }));
  await page.goto('/incidents/401');
  await expect(page.getByRole('tab', { name: 'Attachments', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Comments (0)' }).click();
  await expect(page.getByText('Internal note')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Investigation note' })).toHaveCount(0);
});

test('a supporting responder with a legacy viewer role can resolve but cannot close', async ({ page, api }) => {
  api.me.role = 'VIEWER';
  api.me.memberships = [{ teamId: 203, teamRole: 'RESPONDER' }];
  api.actions = responder;
  await page.goto('/incidents/401');
  await expect(page.getByRole('button', { name: 'Resolve' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(0);
});

test('a lead must confirm closure and the request cannot transfer services', async ({ page, api }) => {
  const changes: unknown[] = [];
  await page.route('**/api/incidents/401/status', route => {
    changes.push(route.request().postDataJSON());
    api.actions = publicActions;
    return route.fulfill({ json: incident(401, publicActions) });
  });
  await page.goto('/incidents/401');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  expect(changes).toHaveLength(0);
  await page.getByRole('button', { name: 'Close incident' }).click();
  await expect.poll(() => changes).toEqual([{ status: 'CLOSED' }]);
  await expect(page.getByRole('button', { name: 'Resolve' })).toHaveCount(0);
});

test('creation depends on eligible services and resets candidates on service change', async ({ page, api }) => {
  await page.goto('/incidents');
  await expect(page.getByText('Checkout timeout')).toBeVisible();
  await expect(page.getByRole('button', { name: 'New Incident' })).toHaveCount(0);
  await page.route('**/api/incidents/creation-services?*', route => route.fulfill({
    json: paged([{ id: 301, title: 'Payments' }, { id: 302, title: 'Orders' }]),
  }));
  await page.route('**/api/incidents/creation-services/301/assignees?*', route =>
    route.fulfill({ json: paged([{ id: 104, username: 'Samir' }]) }));
  await page.reload();
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  await button('New Incident').click();
  await button(/^Service:/).click();
  await button('Payments').click();
  await button(/^Assignee:/).click();
  await button('Samir').click();
  await button(/^Service:/).click();
  await button('Orders').click();
  await expect(button('Assignee: Unassigned')).toBeVisible();
  expect(api.requests).not.toContain('GET /users');
});

test('incident assignment uses a paginated scoped lookup', async ({ page, api }) => {
  await page.route('**/api/incidents/401/assignees?*', route => {
    const second = new URL(route.request().url()).searchParams.get('page') === '1';
    return route.fulfill({ json: { ...paged([{ id: 104, username: second ? 'Samir' : 'Amal' }]), last: second } });
  });
  await page.route('**/api/incidents/401/assign', route => route.fulfill({ json: incident(401, responder) }));
  await page.goto('/incidents/401');
  await page.getByRole('button', { name: /Assign incident/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const sent = page.waitForRequest('**/api/incidents/401/assign');
  await page.getByRole('button', { name: 'Samir' }).click();
  expect((await sent).postDataJSON()).toEqual({ assignedToId: 104 });
  expect(api.requests).not.toContain('GET /users');
});

test('a responder can open audit but a denied incident filter never falls back to global', async ({ page, api }) => {
  api.me.role = 'VIEWER';
  api.me.memberships = [{ teamId: 201, teamRole: 'RESPONDER' }];
  await page.goto('/audit?incidentId=402');
  await expect(page.getByText('Audit unavailable for this incident.')).toBeVisible();
  expect(api.requests).toContain('GET /incidents/402');
  await page.route('**/api/audit?*', route => route.fulfill({ json: paged([]) }));
  await page.getByRole('button', { name: 'Clear filter' }).click();
  await expect(page.getByText('No audit logs found')).toBeVisible();
});

test('legacy manager without membership cannot enter the audit feed', async ({ page, api }) => {
  api.me.memberships = [];
  await page.goto('/audit');
  await expect(page).toHaveURL(/incidents$/);
  await expect(page.getByRole('link', { name: /Audit/ })).toHaveCount(0);
});

test('lost membership clears an open notification preview', async ({ page, api }) => {
  await page.route('**/api/notifications?*', route => route.fulfill({ json: paged(api.me.memberships.length ?
    [{ id: 1, title: 'Restricted preview', incidentId: 401 }] : []) }));
  await page.goto('/incidents/401');
  const bell = page.getByRole('button', { name: 'Notifications', exact: true });
  await bell.click();
  await expect(page.getByText('Restricted preview')).toBeVisible();
  api.me.memberships = [];
  api.actions = publicActions;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByText('Restricted preview')).toHaveCount(0);
  await bell.click();
  await expect(page.getByText("You're all caught up!")).toBeVisible();
});
