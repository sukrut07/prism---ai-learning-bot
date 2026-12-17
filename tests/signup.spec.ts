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

test('signed-out visits, rejected credentials and retry preserve the requested workspace', async ({ page }) => {
  const failures: string[] = [];
  page.on('response', response => {
    if (response.status() >= 400) failures.push(new URL(response.url()).pathname);
  });
  const username = 'session_' + Date.now();
  const destination = '/workspace?view=daily';
  await page.goto(destination);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Username')).toBeVisible();
  expect(failures).toEqual([]);

  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(username);
  await fillSignup(page);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\?view=daily$/);
  await page.locator('.profile-menu summary').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto(destination);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill('wrong-test-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Incorrect username or password');
  await expect(page.getByLabel('Username')).toHaveValue(username);
  await expect(page).toHaveURL(/\/login$/);
  expect(failures).toEqual(['/api/login']);

  await page.getByLabel('Password', { exact: true }).fill('test-prism-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\?view=daily$/);
  await expect(page.locator('.profile-menu summary')).toHaveText('Alex');
  await page.reload();
  await expect(page.locator('.profile-menu summary')).toHaveText('Alex');
});
