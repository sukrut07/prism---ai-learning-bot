import { expect, type Page } from '@playwright/test';

export async function visit(page: Page, name: string) {
  const toggle = page.getByRole('button', { name: 'Features', exact: true });
  const mobile = await page.evaluate(() => matchMedia('(max-width: 850px)').matches);
  await expect(toggle).toHaveAttribute('aria-controls', mobile ? 'feature-dialog' : 'feature-list');
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
  await page
    .getByRole('navigation', { name: 'Dashboard features' })
    .getByRole('button', { name, exact: true })
    .click();
}
