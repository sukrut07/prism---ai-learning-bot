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

test('hero study tour, recall answers and keyboard controls', async ({ page }) => {
  await page.goto('/');
  const tour = page.getByRole('region', { name: 'Study tour' });
  await tour.press('ArrowRight');
  await expect(tour.getByText('Make a study set', { exact: false })).toBeVisible();
  await tour.press('ArrowLeft');
  await expect(tour.getByRole('button', { name: 'Take a lesson' })).toHaveAttribute('aria-pressed', 'true');
  const deck = page.getByRole('region', { name: 'Recall deck' });
  await deck.getByText('Pause rotation').click();
  await deck.getByText('Reveal').click();
  await expect(deck.getByText(/ANSWER/)).toHaveCount(1);
  await deck.getByText('Next ↗').click();
  await expect(deck.getByText('Reveal')).toBeVisible();
});

test('optional setup reviews account and opens selected start page', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Username').fill('login_' + Date.now());
  await page.getByLabel('Password').fill('a-private-test-password');
  await page.getByText('Continue to setup →').click();
  await page.getByLabel('Daily planner').check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Opening Daily planner.')).toBeVisible();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/view=daily/);
});
