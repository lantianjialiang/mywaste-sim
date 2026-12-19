import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openPoster(page: Page) {
  await page.getByRole('button', { name: '生成海报' }).click();
  const canvas = page.getByTestId('poster-canvas');
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
  return canvas;
}

for (const [scale, scope] of [['城市', 'city'], ['全中国', 'china'], ['全世界', 'world']]) {
  for (const theme of ['light', 'dark']) {
    test('poster visual baseline ' + scope + ' ' + theme, async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-19T04:00:00Z'));
      await page.goto('/');
      await page.getByRole('button', { name: scale, exact: true }).click();
      const canvas = await openPoster(page);
      if (theme === 'dark') {
        await page.getByRole('combobox', { name: '主题' }).selectOption(theme);
        await expect(canvas).toHaveAttribute('data-theme', theme);
        await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
      }
      await expect(canvas).toHaveScreenshot(scope + '-' + theme + '.png', { maxDiffPixelRatio: 0.007 });
    });
  }
}

test('PNG dimensions, footer, long names and treatment validation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '自定义城市' }).click();
  await page.getByRole('textbox', { name: '城市名称' }).fill('测试海报非常长的城市名称'.repeat(8));
  await page.getByRole('button', { name: '应用城市' }).click();
  const canvas = await openPoster(page);
  await expect(canvas).toHaveAccessibleDescription(/汉堡.*人班.*焚烧厂定员/);
  expect(await canvas.evaluate((el: HTMLCanvasElement) => [el.width, el.height])).toEqual([2400, 3600]);
  await page.getByRole('combobox', { name: '尺寸' }).selectOption('story');
  await expect(canvas).toHaveAttribute('width', '1080');
  await expect(canvas).toHaveAttribute('height', '1920');
  const image = await canvas.evaluate((el: HTMLCanvasElement) => {
    const context = el.getContext('2d')!;
    const sample = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data].join(',');
    const footer = new Set<string>();
    for (let y = 1820; y < 1915; y += 2) for (let x = 45; x < 1035; x += 3) footer.add(sample(x, y));
    return { footer: footer.size, hero: sample(58, el.height / 6), paper: sample(2, 2), font: document.fonts.check('400 25px "Noto Sans SC"', '生活垃圾') };
  });
  expect(image.hero).not.toBe(image.paper);
  expect(image.footer).toBeGreaterThan(5);
  expect(image.font).toBe(true);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载 PNG' }).click();
  const downloaded = await pending;
  const png = await readFile((await downloaded.path())!);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await page.getByRole('button', { name: '城市', exact: true }).click();
  const recycling = page.getByRole('spinbutton', { name: '物质回收 %' });
  await recycling.fill('100');
  await recycling.press('Enter');
  await page.getByRole('button', { name: '生成海报' }).click();
  await expect(page.getByRole('alert')).toContainText('处理方式违反组分约束');
  await expect(page.getByRole('button', { name: '下载 PNG' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '复制图片' })).toBeDisabled();
});

