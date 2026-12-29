import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { profile } from './signup';

test('notebooks keep separate roadmaps and recent links reopen the selected timeline', async ({ page }) => {
  const api = page.request;
  await api.post('/api/register', {
    data: { profile, name: 'desk_' + randomUUID().slice(0, 8), password: 'test-prism-password' },
  });
  for (const title of ['Physics', 'Biology']) {
    const { id } = await (await api.post('/api/notebooks', { data: { title } })).json();
    const result = await api.post('/api/notebooks/' + id + '/study-plan', {
      data: { goal: title + ' revision', topics: 'Basics\nPractice', days: 2 },
    });
    expect(result.ok()).toBeTruthy();
  }
  await page.goto('/workspace');
  await expect(page.getByLabel('Search library')).toBeInViewport();
  await page.locator('.book-link').filter({ hasText: 'Physics' }).click();
  const dashboard = page.getByRole('region', { name: 'Notebook dashboard' });
  await expect(dashboard).toContainText('Physics revision');
  await page.getByRole('checkbox', { name: 'Day 1' }).check();
  await expect(dashboard).toContainText('1 of 2 milestones complete');
  await expect(page.getByRole('checkbox', { name: 'Day 1' })).toBeEnabled();
  await page.getByRole('button', { name: /Switch notebook/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Biology' }).click();
  await expect(dashboard).toContainText('Biology revision');
  await expect(dashboard).not.toContainText('Physics revision');
  await expect(dashboard).toContainText('0 of 2 milestones complete');
  await page.goto('/workspace?view=recent');
  await page.getByRole('button', { name: /Open roadmap · Physics revision/ }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Physics revision' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Day 1' })).toBeChecked();
});
