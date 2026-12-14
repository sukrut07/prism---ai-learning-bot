import { expect, test } from '@playwright/test';

test('metadata follows navigation and drops public tags on private pages', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('head title')).toHaveCount(1);
  await expect(page).toHaveTitle(/active recall/);
  await page.getByRole('link', { name: 'Explore sample notebook' }).click();
  await expect(page).toHaveTitle(/Graph Algorithms/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/sample$/);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await page.getByRole('link', { name: /Sign in to save/ }).click();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.locator('link[rel=canonical], meta[property^="og:"], script[type="application/ld+json"]')).toHaveCount(0);
});

test('crawler files agree with the public pages', async ({ request, page }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('User-agent: *');
  const sitemap = new URL(robots.match(/^Sitemap: (.+)$/m)![1]);
  expect(sitemap.pathname).toBe('/sitemap.xml');
  if (process.env.PUBLIC_SITE_URL) expect(sitemap.origin).toBe(new URL(process.env.PUBLIC_SITE_URL).origin);
  const xml = await (await request.get(sitemap.pathname)).text();
  const locations = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    return Array.from(doc.querySelectorAll('urlset > url > loc'), el => el.textContent);
  }, xml);
  expect(locations).toEqual([sitemap.origin + '/', sitemap.origin + '/sample']);
  for (const path of ['/llms.txt', '/llms-full.txt', '/robot.md']) {
    const response = await request.get(path);
    expect(response.headers()['content-type']).toMatch(/^text\/(plain|markdown)/);
    const body = await response.text();
    expect(body).toContain('/submission/FEATURE_EVIDENCE.csv');
    expect(body).toContain(sitemap.origin + '/sample');
    expect(body).not.toMatch(/{{|\/workspace|\/capture|\/notebooks\//);
    if (path !== '/llms-full.txt') expect(body).toContain(sitemap.origin + '/llms-full.txt');
  }
});

if (process.env.PRISM_E2E_BUILT === '1') {
  test('JavaScript-free public previews and private shells', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
    for (const [path, type] of [['/', 'WebApplication'], ['/sample', 'LearningResource']]) {
      await page.goto(path + '?ref=test');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
      expect(schema['@type']).toBe(type);
      if (path === '/') expect(schema.featureList).toContain('Active recall');
      else {
        expect(schema.teaches).toContain('Weighted shortest paths');
        expect(schema.isPartOf.url).toBe(new URL('/', schema.url).href);
      }
      expect(new URL(schema.url).pathname).toBe(path);
      expect(new URL(schema.url).search).toBe('');
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', schema.url);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', schema.url);
      await expect(page.locator('meta[name=description]')).toHaveAttribute('content', schema.description);
      expect((await page.request.get(new URL(schema.image).pathname)).headers()['content-type']).toBe('image/png');
    }
    const response = await page.goto('/workspace?book=private-id');
    expect(response?.headers()['x-robots-tag']).toContain('noindex');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    expect(await page.content()).not.toContain('private-id');
    await page.close();
  });

  test('the service worker keeps recall available offline and respects server routes', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.goto('/sitemap.xml');
    expect(await page.locator('loc').count()).toBe(2);
    expect((await page.goto('/missing-page'))?.status()).toBe(404);
    await context.setOffline(true);
    await page.goto('/local/library');
    await expect(page.getByLabel('Title')).toBeVisible();
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  });
}
