import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('build a course and use its study tools without provider keys', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(6000);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const tool = async (name: string) =>
    page
      .getByRole('navigation', { name: 'Dashboard features' })
      .getByRole('button', { name, exact: true })
      .click();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/login');
  await button('Create an account').click();
  await page.getByLabel('Username').fill('tools_' + randomUUID().slice(0, 8));
  await page.getByLabel('Password').fill('test-prism-password');
  await button('Create account').click();
  await button('Knowledge compiler').click();
  await button('Compile notebook ↗').click();
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  await button('Skills & final assessment').click();
  await expect(button('Grade final')).toBeVisible();
  await tool('Playgrounds');
  await expect(page.getByText('4.4631')).toBeVisible();
  await expect(page.getByText('0.2882')).toBeVisible();
  await page.getByRole('combobox', { name: 'Simulation' }).selectOption('KNN');
  await button('Run experiment').click();
  await expect(page.getByText(/Test accuracy/)).toBeVisible({ timeout: 30000 });
  await button('Save to experiment tracker').click();
  await button('Compare saved runs ↗').click();
  await expect(page.getByRole('cell', { name: 'KNN' })).toBeVisible();
  await tool('Whiteboard');
  await button('Box').click();
  const board = page.getByLabel('Drawing board');
  const rect = await board.boundingBox();
  await page.mouse.move(rect!.x + 20, rect!.y + 20);
  await page.mouse.down();
  await page.mouse.move(rect!.x + 140, rect!.y + 120);
  await page.mouse.up();
  await expect(button('Undo my last mark')).toBeEnabled();
  await page.reload();
  await expect(button('Undo my last mark')).toBeEnabled();
  await tool('Lecture companion');
  await page.getByLabel('Lecture note').fill('Regression predicts a numerical quantity');
  await button('Definition').click();
  await button('Save lecture').click();
  await expect(button('Saved')).toBeVisible();
  await tool('Question transformer');
  await button('Local practice').click();
  await page.getByRole('button', { name: 'Reveal answer' }).first().click();
  await expect(page.getByText('5 via C.')).toBeVisible();
  await tool('Code workshop');
  const map = page.getByLabel('File dependency map');
  await expect(map.locator('.react-flow__edge')).toHaveCount(1);
  await map.getByText('model.py').click();
  await expect(page.getByText('Imported by main.py', { exact: false })).toBeVisible();
  await button('SQL').click();
  await button('Run query').click();
  await expect(page.getByText('Query plan')).toBeVisible();
  await tool('Academic hub');
  await page.getByLabel('Announcement or assignment').fill('2027-04-20 Submit report');
  await button('Extract tasks').click();
  await button('Add to planner').click();
  await expect(button('Scheduled')).toBeVisible();
  await button('Semester & grades').click();
  await page.getByLabel('Subject', { exact: true }).fill('Statistics');
  await button('Add subject').click();
  await expect(page.getByText('Projected mark · 80.0%')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await button('Document vault').click();
  await page
    .getByLabel('Private document')
    .setInputFiles({ name: 'proof.txt', mimeType: 'text/plain', buffer: Buffer.from('Private record') });
  await button('Store document').click();
  await expect(page.getByRole('link', { name: /proof.txt/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/workspace#clip=Fuzzy+logic');
  await button('Review for explanation').click();
  await expect(page.getByLabel('Research tool')).toHaveValue('Explanation');
  await expect(page.getByLabel('Project idea, claim or paper excerpts')).toHaveValue('Fuzzy logic');
  expect(errors).toEqual([]);
});
