import { test, expect } from '@playwright/test';

test('career map stacks placards, changes paths and respects reduced motion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /How it works/ }).click();
  const section = page.locator('#career-map');
  await expect(section.locator('.scroll-stack-card')).toHaveCount(7);
  await section.getByRole('button', { name: 'Data analyst' }).click();
  await expect(section.getByRole('img', { name: /Data analyst skill map/ })).toBeVisible();
  await expect(section.getByRole('link', { name: /roadmap/ })).toHaveAttribute('href', /role=Data%20Analyst/);
  await expect(section.getByText('Analyze a sales dataset', { exact: true })).toBeVisible();
  await expect(section.getByRole('link', { name: 'Build my portfolio' })).toHaveAttribute('href', /tab=portfolio/);
  await expect(section.getByRole('link', { name: 'Draft my résumé' })).toHaveAttribute('href', /tab=resume/);
  await page.setViewportSize({ width: 1280, height: 800 });
  await section.locator('.scroll-stack').evaluate((node) => node.scrollIntoView());
  await page.mouse.wheel(0, 460);
  await expect
    .poll(() =>
      section
        .locator('.scroll-stack-card')
        .first()
        .evaluate((node) => getComputedStyle(node).transform),
    )
    .not.toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(section.locator('.scroll-stack-card').first()).toHaveCSS('transform', 'none');
  await page.setViewportSize({ width: 320, height: 568 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await section.getByRole('link', { name: /roadmap/ }).click();
  await expect(page).toHaveURL(/\/login/);
});
