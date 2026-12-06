import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test('desktop runtime publishes actual frame samples', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const canvas = page.locator('#arena');
  await page.locator('#solo').click();
  await page.locator('#start').click();
  await expect(canvas).toHaveAttribute('data-fps', /^\d+\.\d$/, { timeout: 15000 });
  const result = await canvas.evaluate((node: HTMLCanvasElement) => {
    const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    return {
      backend: node.dataset.renderer,
      width: node.width,
      height: node.height,
      devicePixelRatio: window.devicePixelRatio,
      fps: Number(node.dataset.fps),
      frameP95: Number(node.dataset.frameP95),
      drawP95: Number(node.dataset.drawP95),
      heapBytes: memory?.usedJSHeapSize ?? null,
    };
  });
  expect(result.fps).toBeGreaterThan(0);
  expect(result.frameP95).toBeGreaterThan(0);
  expect(result.drawP95).toBeGreaterThanOrEqual(0);
  const path = info.outputPath('frame-metrics.json');
  await writeFile(path, JSON.stringify(result, null, 2));
  await info.attach('frame-metrics', { path, contentType: 'application/json' });
  console.log('FRAME_SAMPLE ' + JSON.stringify(result));
});
