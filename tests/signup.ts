import type { Page } from '@playwright/test';

export const profile = { preferred_name: 'Alex', focus_goal: 50 };

export async function fillSignup(page: Page, password = 'test-prism-password') {
  await page.getByLabel('Preferred name').fill(profile.preferred_name);
  await page.getByLabel('Daily focus goal').fill(String(profile.focus_goal));
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
}
