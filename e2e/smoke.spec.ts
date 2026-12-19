import { expect, test } from '@playwright/test';

test('static site boots', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeAttached();
});
