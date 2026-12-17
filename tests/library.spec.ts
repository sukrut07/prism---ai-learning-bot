import { expect, test } from '@playwright/test';

test('local library filters terms, previews definitions and restores sets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/local/library');
  await page.getByLabel('Title').fill('Waves');
  const notes = page.getByLabel('Notes');
  await notes.fill('Missing definition');
  await page.getByRole('button', { name: 'Save study set' }).click();
  await expect(page.getByRole('alert')).toContainText('colon');
  await notes.fill('Amplitude: Maximum displacement');
  await page.getByRole('button', { name: 'Save study set' }).click();
  await expect(page.getByRole('status')).toContainText('Waves');
  await page.reload();
  await page.getByRole('button', { name: 'Dark theme' }).click();
  const search = page.getByRole('searchbox');
  await search.fill('amplitude');
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByText('Preview concepts').press('Enter');
  await expect(page.getByText('Maximum displacement')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await search.fill('unmatched');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('article')).toHaveCount(2);
});
