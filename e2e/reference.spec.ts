import { expect, test } from '@playwright/test';

test('compare scenarios, show provenance and switch language on a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: '复制', exact: true }).click();
  await page.getByRole('textbox', { name: '人口规模' }).fill('350万');
  await page.getByRole('button', { name: '场景对比', exact: true }).click();
  await expect(page.getByRole('heading', { name: '场景对比' })).toBeVisible();
  await expect(page.locator('.comparison-table .difference').first()).toBeVisible();
  await page.getByRole('button', { name: '数据来源', exact: true }).click();
  await expect(page.getByRole('heading', { name: '数据来源' })).toBeVisible();
  await expect(page.locator('.source-table')).toContainText('复核日期');
  await page.getByRole('button', { name: '口径说明', exact: true }).click();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Methodology' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('button', { name: 'Simulator', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Waste simulator' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

