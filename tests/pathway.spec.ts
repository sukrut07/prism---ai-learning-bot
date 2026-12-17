import { profile } from './signup';
import { visit } from './navigation';
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('guest diagnostic reroutes without creating an account', async ({ page }) => {
  await page.goto('/sample');
  await page.getByText(/Try Skill DNA/).click();
  const graph = page.locator('.dna');
  await graph.getByRole('button', { name: 'DSA evidence 0%' }).click();
  await graph.getByRole('button', { name: 'Start skill check' }).click();
  await graph.getByRole('button', { name: 'Stack', exact: true }).click();
  await expect(graph).toContainText('Review Python before returning to DSA');
  const serve = graph.getByRole('button', { name: 'Serve next' });
  await serve.focus();
  await page.keyboard.press('Enter');
  await expect(graph).toContainText('Served A');
  await expect(graph).toContainText('Served C');
  await graph.getByRole('button', { name: 'B', exact: true }).click();
  await expect(graph).toContainText('Correct.');
  await expect(graph).toContainText('Which traversal');
  await page.getByRole('button', { name: 'Reset trial' }).click();
  await expect(graph.getByRole('button', { name: 'DSA evidence 0%' })).toBeVisible();
  expect((await page.request.get('/api/pathway')).status()).toBe(401);
});

test('adaptive desk, defense, report, project, studio and mobile recovery', async ({ page }) => {
  test.setTimeout(65000);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.request.post('/api/register', {
    data: { profile, name: 'path_' + randomUUID().slice(0, 8), password: 'test-prism-password' },
  });
  await page.goto('/workspace');
  await visit(page,'Skill DNA & pathways');
  await button('Start skill check').click();
  await page.locator('.dna-check').getByRole('button', { name: '2', exact: true }).click();
  await expect(button('Python evidence 14%')).toBeVisible();
  await page.reload();
  await expect(button('Python evidence 14%')).toBeVisible();
  await button('Dark theme').click();
  await page.locator('.dna').scrollIntoViewIfNeeded();
  if (process.env.PRISM_CAPTURE)
    await page.locator('.dna').screenshot({ path: 'evidence/ryze-skill-dna.png' });
  await button('Code Intelligence').click();
  await button('Try sample project').click();
  await expect(page.locator('.intel')).toContainText('2 local dependencies');
  if (process.env.PRISM_CAPTURE)
    await page.locator('.intel').screenshot({ path: 'evidence/ryze-review.png' });
  await page.locator('.intel input[name=answer]').first().fill('app/main.py');
  await page
    .locator('.intel input[name=answer]')
    .evaluateAll((els) => els.slice(1).forEach((e) => ((e as HTMLInputElement).value = 'app/stats.py')));
  await button('Grade defense').click();
  await expect(page.locator('.intel')).toContainText('open-book repository check');
  await button('Career Studio').click();
  await expect(page.locator(".os-form fieldset").first()).toBeVisible();
  for (const group of await page.locator('.os-form fieldset').all())
    await group.locator('input').first().check();
  await page
    .locator('[name=response]')
    .fill('The goal was speed. I built a cache because it saved 30 seconds.');
  await button('Score interview').click();
  await expect(page.locator('.score-report')).toContainText('Recovery plan');
  if (process.env.PRISM_CAPTURE)
    await page.locator('.score-report').screenshot({ path: 'evidence/ryze-report.png' });
  await button('ProjectForge').click();
  await page.getByLabel('Project domain').fill('City transit');
  await button('Build project plan').click();
  await expect(page.locator('.os-form')).toContainText('City transit');
  await page.locator('.os-form section input').first().click();
  await expect(page.locator('.os-form section input').first()).toBeChecked();
  await button('Schedule remaining milestones').click();
  await expect(page.locator('.career [role=status]').last()).toContainText('dated tasks');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await visit(page,'Generative AI Studio');
  await page.getByLabel('Course title').fill('Traversal');
  await page
    .getByLabel('Two or more substantial sentences')
    .fill(
      'Breadth first search discovers vertices layer by layer. Depth first search explores a single branch before backtracking.',
    );
  await button('Generate notebook').click();
  await button('Start lessons').click();
  await expect(page.locator('.lesson')).toBeVisible();
  expect(errors).toEqual([]);
});
