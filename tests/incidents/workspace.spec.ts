import { test, expect, incident, publicActions } from './fixture';

test('public incidents omit investigation counts and account emails', () => {
  const detail = JSON.parse(JSON.stringify(incident(402, publicActions)));
  expect(detail.investigation).toBeUndefined();
  expect(detail.createdBy).toEqual({ id: 102, username: 'Yasmine' });
});

test('logout removes the workspace even when the server cannot end the session', async ({ page, api }) => {
  await page.route('**/api/users?*', (route) => route.fulfill({ json: { content: [] } }));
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
