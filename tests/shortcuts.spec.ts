import { fillSignup } from './signup';
import { test, expect } from '@playwright/test';

test('staggered menu opens the selected notebook tools and dismisses on mobile', async ({ page }) => {
  await page.request.post('/api/auth/demo/ira');
  await page.goto('/workspace');
  const launch = page.getByRole('button', { name: 'Menu', exact: true });
  await launch.click();
  const menu = page.getByRole('dialog', { name: 'PRISM menu' });
  await expect(menu).toBeVisible();
  await expect.poll(() => menu.evaluate(el => el.getBoundingClientRect().left)).toBe(0);
  await page.mouse.move(950, 520);
  await page.mouse.wheel(0, 450);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await menu.evaluate(el => el.getBoundingClientRect().top)).toBe(0);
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
  await fillSignup(page, 'a-private-test-password');
  await page.getByText('Continue to setup →').click();
  await page.getByLabel('Daily planner').check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Opening Daily planner.')).toBeVisible();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/view=daily/);
});

test('the optics cover keeps the study tour below the first screen', async ({ page }) => {
  await page.goto('/');
  const divider = page.locator('.tour-divider');
  await expect(page.getByText('Explore below')).toHaveCount(0);
  const tour = page.getByRole('region', { name: 'Study tour' });
  await divider.waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[1470, 797], [1920, 1080], [768, 1024], [390, 844], [375, 667], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect(divider).toBeInViewport({ ratio: 0.99 });
    expect(await page.locator('.study-guide').evaluate(el => el.getBoundingClientRect().top >= innerHeight)).toBe(true);
    await expect(page.locator('#study-tour')).not.toBeInViewport();
    await expect(tour).not.toBeInViewport();
    await expect(page.getByRole('region', { name: 'Recall deck' })).not.toBeInViewport();
  }
  await tour.scrollIntoViewIfNeeded();
  await expect(tour).toBeInViewport();
});

test('workflow, study metrics and bubble shortcuts work on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const guide = page.getByRole('region', { name: 'From notes to recall.' });
  await expect(guide.getByRole('listitem')).toHaveCount(3);
  await expect(guide.getByRole('article')).toHaveCount(3);
  const menu = guide.getByRole('navigation', { name: 'Quick access' });
  await menu.scrollIntoViewIfNeeded();
  const links = menu.getByRole('link');
  await expect(links).toHaveCount(5);
  expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).toEqual([
    '/sample', '/local/library', '/local/practice', '/local/progress', '/workspace?view=daily',
  ]);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  await links.first().press('Escape');
  const toggle = menu.getByRole('button', { name: 'Toggle quick access' });
  await expect(toggle).toBeFocused();
  await expect(links).toHaveCount(0);
  await toggle.press('Enter');
  await menu.getByRole('link', { name: 'practice' }).click();
  await expect(page.getByRole('button', { name: 'Begin practice' })).toBeVisible();
});

test('career menu aligns numbers and opens separate Launchpad sections', async ({ page }) => {
  await page.request.post('/api/auth/demo/ira');
  await page.goto('/workspace');
  for (const [group, tab] of [['Portfolio', 'My Portfolio'], ['Résumé', 'Resume Builder']]) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const menu = page.getByRole('dialog', { name: 'PRISM menu' });
    const edges = await menu.locator('.sm-panel-item').evaluateAll(items =>
      items.map(item => item.getBoundingClientRect().right - parseFloat(getComputedStyle(item, '::after').right)));
    expect(new Set(edges).size).toBe(1);
    await menu.getByRole('button', { name: group, exact: true }).click();
    await menu.getByRole('button', { name: tab, exact: true }).click();
    await expect(page.locator('.lp [aria-current=page]')).toHaveText(tab);
    await page.reload();
    await expect(page.locator('.lp [aria-current=page]')).toHaveText(tab);
  }
});
