import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { visit } from './navigation';
import { profile } from './signup';

test('switching from Ollama to Groq clears local conversation and draft', async ({ page }) => {
  const name = 'local_' + randomUUID().slice(0, 8);
  await page.request.post('/api/register', { data: { name, profile, password: 'test-prism-password' } });
  await page.route('**/api/career', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), tutor: true, ollama: 'fixture' } });
  });
  const requests: unknown[] = [];
  await page.route('**/api/career/tutor', async (route) => {
    const { provider, history } = route.request().postDataJSON();
    requests.push({ provider, history });
    await route.fulfill({ json: { answer: provider + ' reply' } });
  });
  await page.goto('/workspace');
  await visit(page, 'Groq tutor');
  const toggle = page.getByLabel('Use local AI');
  const question = page.getByLabel('Academic question');
  await toggle.check();
  await question.fill('Local question');
  await page.getByRole('button', { name: 'Ask local AI' }).click();
  await expect(page.getByRole('log')).toContainText('ollama reply');
  await question.fill('Private draft');
  await toggle.uncheck();
  await expect(question).toHaveValue('');
  await question.fill('New question');
  await page.getByRole('button', { name: 'Ask Groq' }).click();
  await expect(page.getByRole('log')).toContainText('groq reply');
  expect(requests).toEqual([{ provider: 'ollama', history: [] }, { provider: 'groq', history: [] }]);
});
