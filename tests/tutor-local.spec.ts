import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { profile } from './signup';

test('notebook tutor searches local evidence without Gemini', async ({ page }) => {
  const signup = await page.request.post('/api/register', {
    data: { name: 'read_' + randomUUID().slice(0, 8), password: 'test-prism-password', profile },
  });
  expect(signup.ok()).toBeTruthy();
  const { id } = await (await page.request.post('/api/notebooks/demo')).json();
  await page.route('**/api/health', route => route.fulfill({ json: { configured: { gemini: false } } }));
  await page.goto('/workspace?book=' + id + '&feature=aid-tutor');
  await page.getByLabel('Question or topic').fill('Explain Dijkstra');
  await expect(page.locator('form').getByRole('button', { name: 'Ask Gemini', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Search locally' }).click();
  const result = page.locator('article.record').filter({ hasText: 'Local reading · excerpts' });
  await expect(result.first()).toContainText('Dijkstra');
  await expect(result.first().locator('blockquote').first()).toBeVisible();
});
