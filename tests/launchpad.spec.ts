import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { profile } from './signup';

test('private Launchpad check, exports, portfolio and revocation on mobile', async ({ page, browser }) => {
  const name = 'lp_' + randomUUID().slice(0, 8);
  const signup = await page.request.post('/api/register', {
    data: { name, profile, password: 'test-prism-password' },
  });
  expect(signup.status()).toBe(201);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/workspace?view=launchpad');
  const area = page.locator('.lp');
  const click = (name: string) => area.getByRole('button', { name, exact: true }).click({ timeout: 5000 });
  const width = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(area).toContainText('Test My Skills');
  await width();
  await click('Test My Skills');
  await area.getByLabel('Assessment skill').selectOption('Python');
  await click('Start assessment');
  await click('2');
  await expect(area).toContainText('Passed.');
  await click('Skill Passport');
  await expect(area).toContainText('Assessed');
  await click('Project Showcase');
  await area.getByLabel('Title', { exact: true }).fill('Optics journal');
  await area.getByLabel('GitHub repository URL').fill('https://github.com/prism/demo');
  await click('Save project');
  await expect(area).toContainText('Private changes saved');
  await click('Resume Builder');
  await click('Save résumé version');
  await expect(area).toContainText('Saved a private résumé');
  for (const type of ['PDF', 'TEX', 'ZIP']) {
    const download = page.waitForEvent('download');
    await area.getByRole('link', { name: type, exact: true }).click();
    expect((await download).suggestedFilename()).toBe('prism.' + type.toLowerCase());
  }
  await width();
  await click('My Portfolio');
  await area.getByLabel('Python · checks and labs').check();
  await area.getByLabel(/Optics journal · links/).check();
  await click('Preview portfolio');
  await area.getByLabel(/I approve/).check();
  await click('Publish portfolio');
  const url = await area.getByRole('link', { name: /Open recruiter/ }).getAttribute('href');
  await width();
  const recruiter = await browser.newPage();
  const qr = await area.locator('.resume-code svg').screenshot();
  await recruiter.goto(new URL('/login', page.url()).href);
  await recruiter.getByText('Scan a résumé').click();
  await recruiter
    .locator('input[type=file]')
    .setInputFiles({ name: 'passport.png', mimeType: 'image/png', buffer: qr });
  const scanned = recruiter.getByRole('link', { name: /Open verified record/ });
  await expect(scanned).toHaveAttribute('href', new URL(url!).pathname);
  await recruiter.goto(new URL((await scanned.getAttribute('href'))!, page.url()).href);
  await expect(recruiter.locator('main')).toContainText('Optics journal');
  await expect(recruiter.locator('main')).toContainText('Python');
  await click('Revoke access');
  await expect(area.getByRole('link', { name: /Open recruiter/ })).toHaveCount(0);
  expect((await recruiter.reload())?.status()).toBe(404);
  await recruiter.close();
  await page.goto('/workspace?view=launchpad&tab=plan&role=Data%20Analyst');
  await expect(area.getByLabel('Target role')).toHaveValue('Data Analyst');
  await click('Add session');
  await area.getByRole('textbox', { name: 'Session 1', exact: true }).fill('Review joins');
  await click('Add session');
  await area.getByRole('textbox', { name: 'Session 2', exact: true }).fill('Study SQL');
  await click('Move session 2 up');
  await click('Save roadmap');
  await expect(area).toContainText('Private changes saved.');
  await page.reload();
  await expect(area.getByRole('textbox', { name: 'Session 1', exact: true })).toHaveValue('Study SQL');
  await width();
  await click('Open Random forest experiment');
  await page.getByRole('button', { name: 'Run experiment', exact: true }).click();
  await expect(page.locator('.studio-banner strong')).toHaveText('0.9833', { timeout: 15000 });
});
