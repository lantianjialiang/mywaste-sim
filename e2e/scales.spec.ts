import { expect, test } from '@playwright/test';

test('all four scales and a custom city load their reference profiles', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '全世界', exact: true }).click();
  await expect(page.getByRole('rowheader', { name: '低收入', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '全中国', exact: true }).click();
  await expect(page.getByRole('rowheader', { name: '中国农村', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '国家', exact: true }).click();
  await page.getByRole('searchbox', { name: '搜索国家' }).fill('Japan');
  await page.getByRole('combobox', { name: '选择国家' }).selectOption('JPN');
  await expect(page.locator('.location')).toContainText(/Japan|日本/);
  await page.getByRole('button', { name: '城市', exact: true }).click();
  await page.getByRole('button', { name: '自定义城市' }).click();
  await page.getByRole('textbox', { name: '城市名称' }).fill('河岸市');
  await page.getByRole('combobox', { name: '参照国家 / 收入组' }).selectOption('LIC');
  await page.getByRole('button', { name: '应用城市' }).click();
  await page.getByRole('textbox', { name: '人口规模' }).fill('20万');
  await expect(page.locator('.location')).toContainText('河岸市');
  await expect(page.locator('.location')).toContainText('20 万');
});

