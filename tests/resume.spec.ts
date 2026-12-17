import { expect, test } from '@playwright/test';
import { visit } from './navigation';

test('demo, sidebar help, opt-in résumé, photo scanning and revocation', async ({ page, browser }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: /Maya/ }).click();
  await expect(page.locator('.next-step')).toContainText('SAMPLE PROGRESS');
  const help = page.getByRole('button', { name: 'About Groq tutor' });
  await expect(page.locator('.rail-item .tool-help')).toHaveCount(55);
  expect(
    await page
      .locator('.tool-tip')
      .evaluateAll((boxes) => boxes.every((box) => (box.lastChild?.textContent?.length || 0) > 25)),
  ).toBeTruthy();
  await help.hover();
  await expect(page.getByRole('tooltip')).toContainText('preview your sources');
  await page.mouse.move(0, 0);
  await help.focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toBeHidden();
  await visit(page, 'Skill DNA & résumé');
  await page.getByLabel(/Include earned/).click();
  await expect(page.getByLabel(/Include earned/)).toBeChecked();
  await page.getByLabel(/Include practice gaps/).click();
  await expect(page.getByLabel(/Include practice gaps/)).toBeChecked();
  await page.getByRole('button', { name: 'Create verification link' }).click();
  const image = await page.locator('.resume-code svg').screenshot();
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await mobile.goto(new URL('/login', page.url()).href);
    await mobile.getByText('Scan a résumé').click();
    await mobile
      .locator('input[type=file]')
      .setInputFiles({ name: 'code.png', mimeType: 'image/png', buffer: image });
    const link = mobile.getByRole('link', { name: /Open verified record/ });
    await expect(link).toBeVisible();
    const url = await link.getAttribute('href');
    expect(url).toBe(new URL(await page.getByLabel('Employer verification link').inputValue()).pathname);
    await mobile.goto(new URL(url!, page.url()).href);
    await expect(mobile.locator('body')).toContainText('Learning experience');
    await expect(mobile.locator('body')).toContainText('Needs practice');
    expect(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.getByRole('button', { name: 'Revoke link' }).click();
    await expect(page.locator('.resume-code')).toHaveCount(0);
    expect((await mobile.reload())?.status()).toBe(404);
  } finally {
    await mobile.close();
  }
});
