import { test, expect } from '@playwright/test';

test('card menu opens the selected notebook tools and dismisses on mobile', async ({ page }) => {
  await page.request.post('/api/auth/demo/ira');
  await page.goto('/workspace');
  const launch = page.getByRole('button', { name: 'Menu', exact: true });
  await launch.click();
  const menu = page.getByRole('dialog', { name: 'PRISM menu' });
  await menu.getByText('Notes & planning').click();
  await menu.getByRole('button', { name: /Study timer/ }).click();
  await expect(page.getByRole('timer')).toHaveText('25:00');
  await page.setViewportSize({ width: 390, height: 844 });
  await launch.click();
  await menu.getByText('Learning', { exact: true }).click();
  await expect(menu.getByText(/Groq tutor/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(launch).toBeFocused();
});
