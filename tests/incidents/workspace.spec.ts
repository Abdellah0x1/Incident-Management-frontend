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
