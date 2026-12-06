import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test('desktop runtime publishes actual frame samples', async ({ page }, info) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    localStorage.setItem('pp-settings', JSON.stringify({ quality: 1.5, sound: false, adaptive: false }));
  });
  await page.goto('/');
  const canvas = page.locator('#arena');
  await page.locator('#solo').click();
  await page.locator('#start').click();
  await expect(canvas).toHaveAttribute('data-fps', /^\d+\.\d$/, { timeout: 15000 });
  const read = () =>
    canvas.evaluate((node: HTMLCanvasElement) => {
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
        sample: Number(node.dataset.frameSamples),
        cacheHits: Number(node.dataset.renderCacheHits),
        cacheMisses: Number(node.dataset.renderCacheMisses),
        vertices: Number(node.dataset.renderVertices),
        drawCalls: Number(node.dataset.renderDrawCalls),
        uploadBytes: Number(node.dataset.renderUploadBytes),
        bufferBytes: Number(node.dataset.renderBufferBytes),
        staticVertices: Number(node.dataset.renderStaticVertices),
        staticUploadBytes: Number(node.dataset.renderStaticUploadBytes),
        culledVertices: Number(node.dataset.renderCulledVertices),
        culledBoxes: Number(node.dataset.renderCulledBoxes),
        shapeHits: Number(node.dataset.renderShapeHits),
        shapeMisses: Number(node.dataset.renderShapeMisses),
        shapeCount: Number(node.dataset.renderShapeCount),
        scale: Number(node.dataset.renderScale),
      };
    });
  const samples = [await read()];
  for (let i = 0; i < 2; i++) {
    const last = samples[samples.length - 1];
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-frame-samples')), { timeout: 10000 })
      .toBeGreaterThan(last.sample);
    samples.push(await read());
  }
  for (const result of samples) {
    expect(result.scale).toBe(1);
    expect(result.fps).toBeGreaterThan(0);
    expect(result.frameP95).toBeGreaterThan(0);
    expect(result.drawP95).toBeGreaterThanOrEqual(0);
    if (result.backend === 'webgl') {
      expect(result.shapeHits).toBeGreaterThan(0);
      expect(result.shapeCount).toBeLessThanOrEqual(128);
      expect(result.staticVertices).toBeGreaterThan(0);
      expect(result.staticUploadBytes).toBe(0);
      expect(result.culledVertices).toBeGreaterThan(0);
      expect(result.drawCalls).toBeGreaterThanOrEqual(3);
      expect(result.drawCalls).toBeLessThanOrEqual(7);
      expect(result.uploadBytes).toBe((result.vertices - result.staticVertices) * 10 * 4);
      expect(result.bufferBytes).toBeGreaterThanOrEqual(result.uploadBytes);
      expect(result.uploadBytes).toBeLessThan(result.vertices * 10 * 4);
    } else {
      expect(result.cacheHits).toBeGreaterThan(result.cacheMisses);
    }
    console.log('FRAME_SAMPLE ' + JSON.stringify(result));
  }
  const path = info.outputPath('frame-metrics.json');
  await writeFile(path, JSON.stringify(samples, null, 2));
  await info.attach('frame-metrics', { path, contentType: 'application/json' });
});
