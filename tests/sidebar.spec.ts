import { profile } from './signup';
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { visit } from './navigation';

test('sidebar filters, remembers the notebook and follows history on desktop and mobile', async ({
  page,
}) => {
  await page.request.post('/api/register', {
    data: { profile, name: 'rail_' + randomUUID().slice(0, 8), password: 'test-prism-password' },
  });
  const { id } = await (await page.request.post('/api/notebooks/demo')).json();
  await page.goto('/workspace');
  const nav = page.getByRole('navigation', { name: 'Dashboard features' });
  await expect(nav.locator('.rail-item > button:first-child')).toHaveCount(55);
  await expect(page.locator('.day-planner,.career,.dna,.smart')).toHaveCount(0);
  await page.getByLabel('Notebook tools use').selectOption(id);
  await page.getByLabel('Find a feature').fill('notetaker');
  await expect(nav.locator('.rail-item > button:first-child')).toHaveCount(1);
  await nav.locator('.rail-item > button:first-child').press('Enter');
  await expect(page.locator('.desk-title h1')).toHaveText('Graph Algorithms');
  await visit(page, 'Daily planner');
  await expect(page.locator('.day-planner')).toBeVisible();
  await expect(page.locator('.career,.dna,.smart,.heatmap')).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Notebook tools use')).toHaveValue(id);
  await expect(nav.locator('[aria-current=page]')).toHaveText('Daily planner');
  await page.goBack();
  await expect(nav.locator('[aria-current=page]')).toHaveText('Notetaker');
  await page.goForward();
  await expect(page.locator('.day-planner')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const features = page.getByRole('button', { name: 'Features', exact: true });
  await expect(features).toHaveAttribute('aria-controls', 'feature-dialog');
  await features.click();
  await expect(nav).toBeVisible();
  await page.getByRole('button',{name:'About Daily planner'}).click();
  await expect(page.getByRole('tooltip')).toContainText('Choose a date');
  await page.getByRole('button',{name:'Close features'}).click();
  await features.click();
  await expect(nav).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(features).toBeFocused();
  await expect(features).toHaveAttribute('aria-expanded', 'false');
  await visit(page, 'Calculate an expression');
  await expect(page.getByRole('combobox', {name:'AI tool', exact: true })).toHaveValue('math');
  await expect(page.locator('.desk-title h1')).toHaveText('Graph Algorithms');
  await page.reload();
  await expect(page.getByRole('combobox', {name:'AI tool', exact: true })).toHaveValue('math');
  await expect(nav).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
