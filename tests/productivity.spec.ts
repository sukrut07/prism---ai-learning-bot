import { visit } from './navigation';
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill('day_' + randomUUID().slice(0, 8));
  await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await visit(page, 'Daily planner');
  await expect(page.getByRole('heading', { name: 'Daily planner', level: 1 })).toBeVisible();
});

test('daily tasks, sign-ins and badge progress persist across reloads', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(page.locator('.visit-streak')).toContainText('1 day signed in');
  await visit(page, 'Badges');
  await expect(button('First step earned')).toBeVisible();
  await visit(page, 'Daily focus');
  await button('Edit focus goal').click();
  await page.getByLabel('Daily minutes').fill('35');
  await button('Save goal').click();
  await visit(page, 'Daily focus');
  await expect(page.locator('.focus-dial')).toContainText('35m');

  await visit(page, 'Daily planner');
  for (const name of ['Read', 'Recall', 'Revise']) {
    await button('Add task').click();
    await page.getByLabel('Task title').fill(name);
    await button('Save task').click();
    await page.getByRole('checkbox', { name: new RegExp('^' + name + ' ') }).check();
    await expect(page.locator('.daily-task input:disabled')).toHaveCount(0);
  }
  await visit(page, 'Badges');
  await expect(button('Getting it done earned')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.badge-info')).toContainText('3 / 3 tasks completed');
  await visit(page, 'Activity trends');
  await button('Tasks').click();
  await expect(page.locator('.chart-numbers')).toContainText('3 tasks done');
  await visit(page, 'Daily planner');
  await button('Previous week').click();
  await visit(page, 'Activity trends');
  await page.locator('.recharts-bar-rectangle').last().click();
  await expect(page.locator('.day-summary')).toContainText('3 of 3 done');
  await page.reload();
  await expect(page.locator('.day-summary')).toContainText('3 of 3 done');
  await visit(page, 'Daily focus');
  await expect(page.locator('.focus-dial')).toContainText('35m');
  await expect(page.locator('.visit-streak')).toContainText('1 day signed in');
  await visit(page, 'Study heatmap');
  await expect(page.locator('.heat-detail')).toContainText('3 actions');
  await visit(page, 'Daily planner');
  await page.getByRole('checkbox', { name: /Revise/ }).uncheck();
  await visit(page, 'Badges');
  await expect(button('Getting it done locked')).toBeVisible();
  await visit(page, 'Daily planner');
  await button('Edit Revise').click();
  await page.getByLabel('Task title').fill('Prepare diagrams');
  await page.getByLabel('Due date').fill('2034-01-20');
  await button('Save task').click();
  await expect(button('Edit Prepare diagrams')).toBeVisible();
  await button('Today').click();
  await expect(page.locator('.day-summary')).toContainText('2 of 2 done');
  await button('Edit Recall').click();
  page.once('dialog', (d) => d.accept());
  await button('Delete task').click();
  await expect(page.locator('.day-summary')).toContainText('1 of 1 done');
});

test('focus chart follows saved sessions and the heatmap opens a day on mobile', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await visit(page, 'Daily focus');
  await button('Open timer').click();
  await page.getByLabel('Timer mode').selectOption('Stopwatch');
  await button('Start').click();
  await expect(page.getByRole('timer')).not.toHaveText('00:00');
  await button('Pause').click();
  await expect(
    page
      .getByText(/s$/)
      .filter({ hasText: /· [1-9]\d*s$/ })
      .first(),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Study desk', exact: true }).click();
  await visit(page, 'Activity trends');
  await button('Focus').click();
  await page.getByLabel('Chart period').selectOption('30');
  await expect(page.locator('.chart-numbers')).toContainText(/[1-9]\d*s focus/);
  await expect(page.locator('.recharts-area')).toBeVisible();
  await button('Dark theme').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, 'Study heatmap');
  const cells = page.locator('.heat-cells button');
  await cells.last().focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(page.locator('.week-strip button[aria-pressed=true]')).not.toHaveAttribute(
    'aria-current',
    'date',
  );
  await button('Today').click();
  await visit(page, 'Study heatmap');
  await expect(cells.last()).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
