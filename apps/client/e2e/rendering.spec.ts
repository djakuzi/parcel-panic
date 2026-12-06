import { test, expect } from '@playwright/test';

test('renderer starts and draws the warehouse and first order guide', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const arena = page.locator('#arena');
  await expect(arena).toHaveAttribute('data-renderer', /^(webgl|canvas2d)$/);
  await page.screenshot({ path: info.outputPath('warehouse-menu.png') });
  await page.locator('#solo').click();
  await page.locator('#difficulty').selectOption('rookie');
  await page.locator('#start').click();
  await expect(page.locator('#first-order-guide')).toContainText('Подойдите');
  await expect(page.locator('#quota')).toHaveText('0/6');
  await expect(page.locator('#contracts')).toContainText('Срочные 0/2 · Сложные 0/2');
  await expect(page.locator('#urgent-order')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: info.outputPath('warehouse-play.png') });
  if ((await arena.getAttribute('data-renderer')) === 'webgl') {
    const error = await arena.evaluate((node: HTMLCanvasElement) =>
      node.getContext('webgl')!.getError(),
    );
    expect(error).toBe(0);
  }
  expect(errors).toEqual([]);
});

test('forced Canvas2D fallback draws a nonempty colorful scene', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') return null;
        return Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  await page.goto('/');
  const arena = page.locator('#arena');
  await expect(arena).toHaveAttribute('data-renderer', 'canvas2d');
  await page.locator('#solo').click();
  await page.locator('#start').click();
  await expect(page.locator('#quota')).toHaveText('0/9');
  await expect
    .poll(async () =>
      arena.evaluate((canvas: HTMLCanvasElement) => {
        const ctx = canvas.getContext('2d')!;
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const colors = new Set<string>();
        for (let i = 0; i < data.length; i += 1600)
          colors.add([data[i], data[i + 1], data[i + 2]].join(','));
        return colors.size;
      }),
    )
    .toBeGreaterThan(20);
  await page.screenshot({ path: info.outputPath('warehouse-canvas2d.png') });
  const background = await arena.evaluate((canvas: HTMLCanvasElement) =>
    Array.from(canvas.getContext('2d')!.getImageData(0, 0, 1, 1).data),
  );
  expect(background).toEqual([199, 221, 224, 255]);
});
