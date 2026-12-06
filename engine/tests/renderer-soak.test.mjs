import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ShapeCache } from '../../.headless/engine/src/renderer/shapeCache.js';
import { VertexStream } from '../../.headless/engine/src/renderer/vertexStream.js';
import { appendDynamic } from '../../.headless/engine/src/renderer/packing.js';

test('7200 synthetic frames keep local mesh and vertex storage bounded', () => {
  const shapes = new ShapeCache();
  const stream = new VertexStream(true);
  const color = [0.2, 0.4, 0.7];
  const start = performance.now();
  let peak = 0;
  for (let frame = 0; frame < 7200; frame++) {
    shapes.begin();
    stream.reset();
    for (let i = 0; i < 18; i++) {
      const size = 0.6 + (i % 6) * 0.1;
      appendDynamic(stream, shapes, [
        i * 0.5 + Math.sin(frame * 0.01),
        0.5,
        Math.cos(frame * 0.02 + i),
        size,
        0.8,
        size,
        color,
        frame * 0.02 + i,
        i % 2 ? 0.08 : 0,
      ]);
    }
    peak = Math.max(peak, stream.capacityBytes);
    assert.ok(shapes.size <= 128);
    assert.ok(stream.capacityBytes <= 262144);
    if (frame > 1) assert.equal(shapes.misses, 0);
  }
  console.log(
    'PACK_SOAK ' +
      JSON.stringify({
        frames: 7200,
        boxes: 18,
        elapsedMs: performance.now() - start,
        shapeCount: shapes.size,
        peakBufferBytes: peak,
      }),
  );
  stream.clear();
  shapes.clear();
  assert.equal(shapes.size, 0);
  assert.equal(stream.capacityBytes, 16384);
});
