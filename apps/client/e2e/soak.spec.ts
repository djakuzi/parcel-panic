import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test('repeated arena sessions keep renderer resources bounded', async ({ page }, info) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    localStorage.setItem('pp-profile-v1', JSON.stringify({ version: 1, xp: 200 }));
    localStorage.setItem(
      'pp-settings',
      JSON.stringify({ quality: 1, sound: false, adaptive: false }),
    );
  });
  await page.goto('/');
  const cdp = await page.context().newCDPSession(page);
  const canvas = page.locator('#arena');
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const usage = await cdp.send('Runtime.getHeapUsage');
    return usage.usedSize;
  };
  const baseline = await heap();
  const runs = [];
  try {
    for (const arena of ['sector07', 'factory', 'reactor']) {
      await page.locator('#solo').click();
      await page.locator('#arena-select').selectOption(arena);
      await page.locator('#start').click();
      await expect
        .poll(async () => Number(await canvas.getAttribute('data-frame-samples')), {
          timeout: 20000,
        })
        .toBeGreaterThanOrEqual(2);
      const result = await canvas.evaluate((node: HTMLCanvasElement) => ({
        backend: node.dataset.renderer,
        fps: Number(node.dataset.fps),
        shapeCount: Number(node.dataset.renderShapeCount),
        bufferBytes: Number(node.dataset.renderBufferBytes),
        gpuPending: Number(node.dataset.gpuPending),
      }));
      expect(result.shapeCount).toBeLessThanOrEqual(128);
      expect(result.gpuPending).toBeLessThanOrEqual(4);
      expect(result.fps).toBeGreaterThan(0);
      await page.screenshot({ path: info.outputPath('visual-' + arena + '-720p.png') });
      await page.keyboard.press('Escape');
      await page.locator('#exit').click();
      await expect(page.locator('#solo')).toBeVisible();
      await expect(canvas).not.toHaveAttribute('data-frame-samples', /.+/);
      runs.push({ arena, ...result, heapAfterGC: await heap() });
    }
    const result = { baselineHeapAfterGC: baseline, runs };
    console.log('BROWSER_SOAK ' + JSON.stringify(result));
    const path = info.outputPath('soak-metrics.json');
    await writeFile(path, JSON.stringify(result, null, 2));
    await info.attach('soak-metrics', { path, contentType: 'application/json' });
  } finally {
    await cdp.detach();
  }
});
