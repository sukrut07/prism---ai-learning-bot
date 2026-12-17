import { fillSignup, profile } from './signup';
import { visit } from './navigation';
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('career practice, public evidence and revocation on mobile', async ({ page, browser }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'lab_' + randomUUID().slice(0, 8);
  const source = await page.request.get('/backend/career.py');
  expect([403, 404]).toContain(source.status());
  await page.goto('/login');
  await button('Create an account').click();
  await page.getByLabel('Username').fill(name);
  await fillSignup(page);
  await button('Create account').click();
  await page.setViewportSize({ width: 390, height: 850 });
  await visit(page, 'Groq tutor');
  await expect(page.getByLabel('Academic question')).toBeVisible();
  await visit(page, 'Roadmap CodeLab');
  await page.getByLabel('Roadmap', { exact: true }).selectOption('computer-science');
  await expect(page.locator('.career .monaco-editor').first()).toBeVisible();
  await button('Practice interview').click();
  await button('Newest unmatched').click();
  await expect(page.locator('.career [role=status]')).toContainText('Correct.');
  await visit(page, 'Skill DNA & résumé');
  await button('Create verification link').click();
  const url = await page.getByLabel('Employer verification link').inputValue();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const reviewer = await browser.newPage();
  await reviewer.goto(url);
  await expect(reviewer.getByRole('heading', { name })).toBeVisible();
  await button('Revoke link').click();
  await expect(button('Create verification link')).toBeVisible();
  expect((await reviewer.reload())?.status()).toBe(404);
  await reviewer.close();
});

test('tutor previews a private notebook, switches modes and draws a provider fixture', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'tutor_' + randomUUID().slice(0, 8);
  await page.request.post('/api/register', { data: { profile, name, password: 'test-prism-password' } });
  const { id } = await (await page.request.post('/api/notebooks/demo')).json();
  await page.route('**/api/career', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), tutor: true } });
  });
  await page.route('**/api/career/tutor', async (route) => {
    const body = route.request().postDataJSON();
    expect(body.history).toEqual([]);
    expect(body.diagram).toBe('mind map');
    expect(body.scope).toBe(id);
    await route.fulfill({
      json: {
        answer: 'A graph [1]',
        nodes: ['Root', 'Left', 'Right'],
        edges: [
          [0, 1],
          [0, 2],
        ],
        sources: [{ kind: 'Source', label: 'Graphs', text: 'Fixture passage' }],
      },
    });
  });
  await page.goto('/workspace');
  await page.setViewportSize({ width: 390, height: 850 });
  await visit(page, 'Groq tutor');
  const mode = page.getByLabel('Teaching mode');
  await expect(mode.locator('option')).toHaveCount(10);
  await mode.selectOption('Exam');
  await page.getByLabel('Exam length').selectOption('10');
  await page.getByLabel('Study context').selectOption(id);
  await page.getByLabel('Academic question').fill('Describe Dijkstra');
  await button('Preview excerpts').click();
  await expect(page.locator('.copilot details')).toContainText('Syllabus');
  await button('Search locally').click();
  await expect(page.getByRole('log')).toContainText('Local reading');
  await expect(page.getByRole('log')).toContainText('Dijkstra');
  await button('Clear chat').click();
  await page.getByLabel('Academic question').fill('Draw Dijkstra');
  await mode.selectOption('Diagram');
  await page.getByLabel('Diagram type').selectOption('mind map');
  await button('Ask Groq').click();
  await expect(page.getByRole('img', { name: 'Root to Left. Root to Right' })).toBeVisible();
  await button('[1]').click();
  await expect(page.getByText('Fixture passage', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await mode.selectOption('Viva');
  await expect(page.getByText(/spoken or typed question/)).toBeVisible();
  await page.getByLabel('Study context').selectOption('general');
  await expect(page.locator('.copilot article')).toHaveCount(0);
});
