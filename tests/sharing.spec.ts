import { visit } from './navigation';
import { expect, test, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

async function register(page: Page, path: string) {
  const username = 'share_' + randomUUID().slice(0, 8);
  await page.goto(path);
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  return username;
}

test('viewer joins via a QR link after sign-in, leaves, rejoins by code and loses access on removal', async ({ page, browser }) => {
  const owner = await register(page, '/login');
  await visit(page, 'AI Academy');
  await page.getByRole('button', { name: /Explore sample notebook/ }).click();
  await page.getByRole('button', { name: 'Members', exact: true }).click();
  const modal = page.getByRole('dialog');
  await modal.getByRole('button', { name: 'Generate code & QR' }).click();
  await expect(modal.locator('.invite-box > svg')).toBeVisible();
  const code = await modal.locator('code').innerText();
  const link = await modal.getByRole('link', { name: /Open join link/ }).getAttribute('href');
  expect(link).toBe(new URL('/workspace#join=' + code.replaceAll('-', ''), page.url()).href);

  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const viewer = await register(guest, link!);
    const picker = guest.getByRole('dialog');
    const join = picker.getByRole('button', { name: 'Join notebook', exact: true });
    await expect(picker.getByLabel('Join code')).toHaveValue(code.replaceAll('-', ''));
    await join.click();
    await expect(guest.getByText('Shared by ' + owner + ' · Read only')).toBeVisible();
    await expect(guest.getByRole('button', { name: 'Members' })).toHaveCount(0);
    await guest.getByText('Graph algorithms (demo).pdf · source').click();
    await expect(guest.locator('.shared-reader details[open]').getByText(/Dijkstra finds shortest paths/)).toBeVisible();
    expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await guest.getByRole('link', { name: 'Study desk', exact: true }).click();
    await guest.getByRole('button', { name: /Graph Algorithms · Shared by/ }).click();
    guest.once('dialog', d => d.accept());
    await guest.getByRole('button', { name: 'Leave notebook' }).click();
    await guest.getByRole('button', { name: 'Notebook', exact: true }).click();
    await join.click();
    await picker.getByLabel('Join code').fill('INVALID');
    await join.click();
    await expect(picker.getByRole('alert')).toContainText('invalid');
    await picker.getByLabel('Join code').fill(code.toLowerCase());
    await join.click();
    await expect(guest.getByRole('heading', { name: 'Study materials' })).toBeVisible();

    await modal.getByRole('button', { name: 'Refresh members' }).click();
    await expect(modal.getByText(viewer + ' · Viewer')).toBeVisible();
    page.once('dialog', d => d.accept());
    await modal.getByRole('button', { name: 'Remove' }).click();
    await expect(modal.getByRole('button', { name: 'Generate code & QR' })).toBeVisible();
    await guest.reload();
    await expect(guest.getByRole('alert')).toContainText('Notebook unavailable');
  } finally {
    await guest.close();
  }
});
