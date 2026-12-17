import { expect, test } from '@playwright/test';
import { fillSignup } from './signup';

test('signup requires a profile and matching passwords before direct or guided setup', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill('learner_' + Date.now());
  await page.getByLabel('Password', { exact: true }).fill('test-prism-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Preferred name')).toBeFocused();
  await fillSignup(page);
  const confirmation = page.getByLabel('Confirm password');
  await confirmation.fill('different-password');
  await page.getByText('Continue to setup →').click();
  await expect(confirmation).toBeFocused();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(confirmation).toBeFocused();
  await confirmation.fill('test-prism-password');
  await page.getByRole('button', { name: /Review/ }).click();
  await expect(page.getByText('Alex · 50 minutes per day')).toBeVisible();
  await page.getByRole('button', { name: '1 Account' }).click();
  await page.getByText('Use existing account').click();
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByLabel('Preferred name')).toHaveCount(0);
});
