import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('keep Shanghai settings after reopening and restore exported scenarios', async ({ context, page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: '人口规模' }).fill('200万');
  await page.locator('#age-child').press('Home');
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('wastesim')))).toBe(true);
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByRole('textbox', { name: '人口规模' })).toHaveValue('2,000,000');
  await expect(other.locator('#age-child')).toHaveValue('0');
  await other.close();

  await page.getByRole('button', { name: '新建', exact: true }).click();
  await page.getByRole('button', { name: '重命名' }).click();
  await page.getByRole('textbox', { name: '场景名称' }).fill('教学案例');
  await page.getByRole('button', { name: '保存名称' }).click();
  await page.getByRole('button', { name: '复制', exact: true }).click();
  await expect(page.getByRole('option', { name: '教学案例 副本', exact: true })).toBeAttached();
  await page.getByRole('button', { name: '删除', exact: true }).click();
  await expect(page.getByRole('option', { name: '教学案例 副本', exact: true })).toHaveCount(0);

  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 JSON' }).click();
  const download = await pending;
  const payload = await readFile((await download.path())!);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: '清除全部数据' }).click();
  await expect(page.getByTestId('scenario-status')).toHaveText('本地数据已清除。');
  await page.getByTestId('import-file').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByTestId('scenario-status')).toContainText('导入失败');
  await page.getByTestId('import-file').setInputFiles({ name: 'wastesim.json', mimeType: 'application/json', buffer: payload });
  await expect(page.getByTestId('scenario-status')).toHaveText('场景导入成功。');
  await expect(page.getByRole('option', { name: '教学案例', exact: true })).toBeAttached();
});

