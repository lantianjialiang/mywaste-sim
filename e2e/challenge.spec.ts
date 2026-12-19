import { expect, test } from '@playwright/test';

test('Shanghai mission awards a badge after a successful strategy change', async ({ page }) => {
  await page.goto('/');
  const mission = page.getByRole('button', { name: /原生垃圾零填埋/ });
  await mission.click();
  await expect(mission).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('当前评分', { exact: true })).toBeVisible();
  const landfill = page.getByRole('spinbutton', { name: '卫生填埋 %' });
  await landfill.fill('0');
  await landfill.press('Enter');
  const incineration = page.getByRole('spinbutton', { name: '焚烧发电 %' });
  await incineration.fill('75');
  await incineration.press('Enter');
  await expect(page.getByText('任务达成 · 徽章已获得', { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('wastesim'))).toContain('shanghai');
  await page.reload();
  await expect(page.getByRole('button', { name: /原生垃圾零填埋.*已获徽章/ })).toBeVisible();
  await page.getByRole('button', { name: '全世界', exact: true }).click();
  await page.getByRole('combobox', { name: /未来推演/ }).selectOption('2050');
  await expect(page.locator('.location')).toContainText('2050 推演');
});
