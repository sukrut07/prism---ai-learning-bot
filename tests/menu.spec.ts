import { test, expect } from '@playwright/test';

test('appearance follows the learner and the grid preference stays on the home page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await page.getByRole('button', { name: 'Hide background grid' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.grid-bg')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show background grid' }).click();
  await expect(page.locator('.grid-bg')).toBeVisible();
  await page.getByRole('link', { name: 'Explore sample notebook' }).click();
  await expect(page.locator('html')).toHaveClass(/night/);
  await page.getByRole('button', { name: 'Light theme' }).click();
  await page.locator('a.brand').click();
  await expect(page.getByRole('button', { name: 'Light theme' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).not.toHaveClass(/night/);
});

test('quick find filters destinations and supports keyboard navigation', async ({ page }) => {
  await page.goto('/');
  const find = page.getByRole('button', { name: 'Quick find' });
  await find.click();
  const input = page.getByRole('textbox', { name: 'Find a page' });
  await expect(input).toBeFocused();
  await input.fill('missing destination');
  await expect(page.getByText(/No pages found/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(find).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(input).toHaveValue('');
  await input.fill('flashcards');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/local\/practice$/);
  await expect(page.getByRole('button', { name: 'Begin practice' })).toBeVisible();
});

test('desktop recall dropdown and narrow-screen menu dismiss and open destinations', async ({ page }) => {
  await page.goto('/');
  const recall = page.getByRole('button', { name: 'Local recall' });
  await recall.click();
  await expect(page.getByRole('link', { name: /Note library/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(recall).toBeFocused();
  await expect(recall).toHaveAttribute('aria-expanded', 'false');

  await page.setViewportSize({ width: 320, height: 630 });
  const menu = page.getByRole('button', { name: 'Study menu' });
  await menu.click();
  await expect(page.getByRole('navigation', { name: 'Study pages' }).getByRole('link')).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page.getByRole('link', { name: /Progress/ }).click();
  await expect(page).toHaveURL(/\/local\/progress$/);
  await expect(page.getByRole('button', { name: 'Light theme' })).toBeVisible();
});
