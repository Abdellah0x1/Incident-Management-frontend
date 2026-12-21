import { expect, test } from '@playwright/test';
import { installApi } from './fixture';

test('a lead can search beyond the first hundred and add only on their own team', async ({ page }) => {
  const { changes, reads } = await installApi(page, 'lead');
  await page.goto('/teams');
  await page.getByRole('button', { name: 'Members of Orders' }).click();
  await expect(page.getByText('No members found.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add member' })).toHaveCount(0);
  expect(reads.some((path) => path.includes('/teams/202/members'))).toBe(false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Members of Payments' }).click();
  await expect(page.getByLabel('Team role for employee')).toBeVisible();
  for (const name of ['dual', 'peer', 'retired']) {
    await expect(page.getByLabel(`Team role for ${name}`)).toHaveCount(0);
  }
  await expect(page.getByLabel('Remove peer')).toHaveCount(0);
  await expect(page.getByLabel('Remove retired')).toBeVisible();
  await page.getByRole('button', { name: 'Add member' }).click();
  await expect(page.getByLabel('Role for new member').locator('option')).toHaveCount(2);
  await page.getByLabel('Role for new member').selectOption('RESPONDER');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('employee6', { exact: true })).toBeVisible();
  await page.getByLabel('Search users').fill('employee111');
  await page.getByRole('button', { name: 'Add employee111' }).click();
  await expect(page.getByLabel('Team role for employee111')).toHaveValue('RESPONDER');
  expect(changes).toEqual([{ path: '/api/teams/201/members/1111', method: 'PUT', body: { teamRole: 'RESPONDER' } }]);
  expect(reads.filter((url) => url === '/api/users/me').length).toBeGreaterThan(1);
});

test('platform admin with legacy VIEWER can grant leads and gets a service conflict', async ({ page }) => {
  const { changes } = await installApi(page, 'admin');
  await page.goto('/teams');
  await page.getByRole('button', { name: 'Members of Payments' }).click();
  await page.getByLabel('Team role for employee').selectOption('TEAM_LEAD');
  await expect(page.getByLabel('Team role for employee')).toHaveValue('TEAM_LEAD');
  await expect.poll(() => changes[0]?.body).toEqual({ teamRole: 'TEAM_LEAD' });
  await page.keyboard.press('Escape');
  await page.getByLabel('Delete Empty').click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText(/Empty owns or supports a service/)).toBeVisible();
});

test('platform access and scoped roles are distinct on the profile', async ({ page }) => {
  await installApi(page, 'lead');
  await page.goto('/profile');
  await expect(page.getByText('Platform role', { exact: true })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Payments' })).toContainText('Team lead');
  await expect(page.getByRole('listitem').filter({ hasText: 'Orders' })).toContainText('Observer');
});

test('removing a supporter preserves ownership and refreshes the catalog', async ({ page }) => {
  const { changes } = await installApi(page, 'admin');
  await page.goto('/services');
  await page.getByLabel('Manage ownership for Checkout').click();
  await expect(page.getByLabel('Toggle Payments support')).toBeDisabled();
  await page.getByLabel('Remove supporter Orders').click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  const row = page.getByRole('row').filter({ hasText: 'Checkout' });
  await expect(row).not.toContainText('Orders');
  await expect(row).toContainText('Infrastructure');
  expect(changes).toEqual([{ path: '/api/services/301/ownership', method: 'PUT',
    body: { ownerTeamId: 201, supportingTeamIds: [203] } }]);
});

test('map a legacy service to a team beyond the first hundred', async ({ page }) => {
  const { changes } = await installApi(page, 'admin');
  await page.goto('/services');
  await page.getByRole('button', { name: 'Unmapped (1)' }).click();
  await expect(page.getByText('Checkout', { exact: true })).toHaveCount(0);
  await page.getByLabel('Manage ownership for Legacy').click();
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await page.getByLabel('Search teams').fill('Remote');
  await page.getByLabel('Set Remote as owner').click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('All services have an owner')).toBeVisible();
  expect(changes[0].body).toEqual({ ownerTeamId: 306, supportingTeamIds: [] });
});

test('a new service requires one owner and cannot also use it as support', async ({ page }) => {
  const { changes } = await installApi(page, 'admin');
  await page.goto('/services');
  await page.getByRole('button', { name: 'New service' }).click();
  await page.getByLabel('Title', { exact: true }).fill('Billing');
  await page.getByLabel('Description', { exact: true }).fill('Charges');
  const submit = page.getByRole('button', { name: 'Create service' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('Toggle Orders support').click();
  await page.getByLabel('Set Orders as owner').click();
  await page.getByLabel('Toggle Payments support').click();
  await submit.click();
  await expect(page.getByRole('row').filter({ hasText: 'Billing' })).toBeVisible();
  expect(changes[0].body).toEqual({ title: 'Billing', description: 'Charges', ownerTeamId: 202, supportingTeamIds: [201] });
});

test('legacy admin cannot access team or service writes without the new contracts', async ({ page }) => {
  const { changes } = await installApi(page, 'legacy');
  await page.goto('/teams');
  await expect(page.getByText(/Team management requires/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'New team' })).toHaveCount(0);
  await page.getByLabel('Members of Payments').click();
  await expect(page.getByText('peer', { exact: true })).toBeVisible();
  await expect(page.getByText('Add member')).toHaveCount(0);
  await page.goto('/services');
  await expect(page.getByText('Checkout', { exact: true })).toBeVisible();
  await expect(page.getByText('New service')).toHaveCount(0);
  await expect(page.getByText('Ownership', { exact: true })).toHaveCount(0);
  expect(changes).toEqual([]);
});

test('PR 05 alone does not unlock service ownership', async ({ page }) => {
  await installApi(page, 'beforeOwnership');
  await page.goto('/services');
  await expect(page.getByText(/Ownership controls are unavailable/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'New service' })).toBeDisabled();
  await expect(page.getByText('Ownership', { exact: true })).toHaveCount(0);
});

test('revocation during an edit refreshes the profile and removes controls without logout', async ({ page }) => {
  const { me } = await installApi(page, 'lead');
  await page.goto('/teams');
  await page.getByLabel('Members of Payments').click();
  const select = page.getByLabel('Team role for employee');
  await expect(select).toBeVisible();
  await page.route('/api/teams/201/members/101', async (route) => {
    if ('memberships' in me) me.memberships?.splice(0, 1);
    await route.fulfill({ status: 403, json: {} });
  });
  await select.selectOption('RESPONDER');
  await expect(page.getByText('You no longer have permission for this change.')).toBeVisible();
  await expect(page.getByText('Team members and their roles.')).toBeVisible();
  await expect(select).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add member' })).toHaveCount(0);
  await expect(page).toHaveURL(/teams$/);
});

test('ownership and membership dialogs fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await installApi(page, 'admin');
  for (const [path, button] of [['/services', 'Manage ownership for Checkout'], ['/teams', 'Members of Payments']]) {
    await page.goto(path);
    await page.getByLabel(button).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    if (path === '/teams') await expect(page.getByLabel('Team role for employee')).toBeVisible();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth && el.clientHeight <= innerHeight)).toBe(true);
  }
});
