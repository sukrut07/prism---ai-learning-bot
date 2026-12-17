import { profile } from './signup';
import { test, expect } from '@playwright/test';
import { visit } from './navigation';
import { randomUUID } from 'node:crypto';

test('teacher publishes a recording and student watches, resets, passes and submits', async ({
  browser,
  page,
  baseURL,
}) => {
  test.setTimeout(60000);
  const teacher = await browser.newContext({ baseURL });
  try {
    const host = await teacher.newPage();
    for (const p of [host, page]) {
      await p.route('https://example.org/blue.webm', (route) =>
        route.fulfill({ path: 'tests/fixtures/blue.webm', contentType: 'video/webm' }),
      );
      await p.request.post('/api/register', {
        data: { profile, name: 'room_' + randomUUID().slice(0, 8), password: 'long-test-password' },
      });
    }
    await host.request.post('/api/classrooms', { data: { name: 'Painting' } });
    const [room] = await (await host.request.get('/api/classrooms')).json();
    await host.request.post('/api/classrooms/' + room.id + '/assignments', {
      data: { title: 'Colours', material: 'Describe blue', due: '2020-01-01' },
    });
    await page.request.post('/api/classrooms/join', { data: { code: room.invite } });
    await host.goto('/workspace');
    await visit(host, 'Classrooms & Meet');
    await host.getByText('Post a lecture').click();
    await host.getByLabel('Lecture title').fill('Blue sky');
    await host.getByLabel('Due date (UTC)').fill('2020-01-01');
    await host.getByLabel('Direct HTTPS video link').fill('https://example.org/blue.webm');
    await host.getByText('Preview & split').click();
    await host.getByLabel('Checkpoint question').fill('Which hue?');
    await host.getByLabel('Choice A').fill('Blue');
    await host.getByLabel('Choice B').fill('Red');
    await host.getByText('Publish lecture').click();
    await expect(host.getByText('Follow-up · 2 overdue')).toBeVisible();
    await page.addInitScript(() => {
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: async () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d')!;
          setInterval(() => ctx.fillRect(0, 0, 300, 150), 100);
          return canvas.captureStream(10);
        },
      });
    });
    await page.goto('/workspace');
    await page.bringToFront();
    await visit(page, 'Classrooms & Meet');
    await page.getByText(/Study lecture/).click();
    await page.getByText('Play segment').click();
    const video = page.locator('.class-player video');
    await video.evaluate((el: HTMLVideoElement) => {
      el.playbackRate = 2;
      el.currentTime = 2.8;
    });
    await expect(video).toHaveJSProperty('playbackRate', 1);
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeLessThan(2);
    await expect(page.getByText('Which hue?')).toBeVisible({ timeout: 9000 });
    await page.getByLabel('Blue', { exact: true }).check();
    await page.getByText('Enable focus camera').click();
    await expect(page.getByText(/Quiz restarted/)).toBeVisible({ timeout: 24000 });
    await expect(page.getByLabel('Blue', { exact: true })).not.toBeChecked();
    await page.getByText('Stop camera').click();
    await page.getByLabel('Blue', { exact: true }).check();
    await page.getByText('Check answer').click();
    await expect(page.getByText(/10 pts/)).toBeVisible();
    await page.getByLabel('Your response').fill('The sky');
    await page.getByText('Submit assignment').click();
    await expect(page.getByText('Update submission')).toBeVisible();
    await host.getByText('Refresh room').click();
    await expect(host.getByText('Follow-up · 0 overdue')).toBeVisible();
    await expect(host.getByText('1 of 1 completed')).toBeVisible();
    await expect(host.getByText('1 of 1 submitted')).toBeVisible();
    await host.getByText(/On track/).click();
    await expect(host.getByText('The sky', { exact: true })).toBeVisible();
  } finally {
    await teacher.close();
  }
});
