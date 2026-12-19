import { expect, test } from '@playwright/test';

test('reopen offline, load country data and export a poster without external requests', async ({ page, context }) => {
  test.setTimeout(70_000);
  const external: string[] = [];
  context.on('request', request => {
    if (request.url().startsWith('http') && !request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('heading', { name: '城市循环行动' }).waitFor();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: '国家', exact: true }).click();
  await page.getByRole('combobox', { name: '选择国家' }).selectOption('JPN');
  await page.getByRole('button', { name: '生成海报' }).click();
  await expect(page.getByTestId('poster-canvas')).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载 PNG' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
  expect(external).toEqual([]);
});

