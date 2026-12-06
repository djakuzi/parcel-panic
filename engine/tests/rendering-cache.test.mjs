import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GeometryCache } from '../../.headless/engine/src/renderer/geometryCache.js';
import { meshBox, shadeFace, sunlight } from '../../.headless/engine/src/renderer/mesh.js';
import { VertexStream } from '../../.headless/engine/src/renderer/vertexStream.js';

const box = [1, 2, 3, 1.5, 0.8, 1, [0.2, 0.6, 0.9], 0.4, 0.1];

test('cache reuses geometry despite color, light and ordering changes', () => {
  const cache = new GeometryCache();
  cache.begin();
  const first = cache.get(box);
  assert.equal(cache.misses, 1);
  const moved = [...box];
  moved[0]++;
  assert.notEqual(cache.get(moved), first);
  cache.begin();
  const recolored = [...box];
  recolored[6] = [1, 0.3, 0.2];
  cache.get(moved);
  assert.equal(cache.get(recolored), first);
  assert.equal(cache.hits, 2);
  assert.equal(cache.misses, 0);
  for (const light of [0, 0.4, Math.PI / 2]) {
    const faces = first.map((face) => ({
      points: face.points,
      color: shadeFace(face.normal, recolored[6], sunlight(light), [0, 0, 0]),
    }));
    assert.deepEqual(faces, meshBox(recolored, light));
  }
  cache.begin();
  cache.get(moved);
  cache.begin();
  assert.notEqual(cache.get(box), first);
  cache.clear();
  assert.equal(cache.hits, 0);
  assert.equal(cache.misses, 0);
});

test('geometry key invalidates every position, size, yaw and bevel change', () => {
  const cache = new GeometryCache();
  cache.begin();
  const first = cache.get(box);
  for (const index of [0, 1, 2, 3, 4, 5, 7, 8]) {
    const changed = [...box];
    changed[index] += 0.01;
    assert.notEqual(cache.get(changed), first);
  }
  assert.equal(cache.misses, 9);
  const ordinary = box.slice(0, 7);
  assert.equal(cache.get(ordinary), cache.get([...ordinary, 0, 0]));
});

test('vertex stream preserves exact interleaving, grows, and reuses capacity', () => {
  const stream = new VertexStream();
  const initial = stream.capacityBytes;
  for (let i = 0; i < 1000; i++) stream.append([i, 1, 2], [0.25, 0.5, 0.75], 0.5);
  assert.equal(stream.vertices, 1000);
  assert.ok(stream.capacityBytes > initial);
  assert.deepEqual([...stream.view().slice(-7)], [999, 1, 2, 0.25, 0.5, 0.75, 0.5]);
  const grown = stream.capacityBytes;
  const buffer = stream.view().buffer;
  stream.reset();
  stream.append([3, 4, 5], [1, 0, 0]);
  assert.equal(stream.capacityBytes, grown);
  assert.equal(stream.view().buffer, buffer);
  assert.deepEqual([...stream.view()], [3, 4, 5, 1, 0, 0, 1]);
  stream.clear();
  assert.equal(stream.capacityBytes, initial);
  assert.equal(stream.vertices, 0);
});

function reference(boxes, light) {
  const data = [];
  for (const command of boxes)
    for (const face of meshBox(command, light))
      for (let i = 1; i < face.points.length - 1; i++)
        for (const p of [face.points[0], face.points[i], face.points[i + 1]])
          data.push(...p, ...face.color, 1);
  return new Float32Array(data);
}

function cached(boxes, light, cache, stream) {
  const sun = sunlight(light);
  const color = [0, 0, 0];
  cache.begin();
  stream.reset();
  for (const command of boxes)
    for (const face of cache.get(command)) {
      shadeFace(face.normal, command[6], sun, color);
      for (let i = 1; i < face.points.length - 1; i++) {
        stream.append(face.points[0], color);
        stream.append(face.points[i], color);
        stream.append(face.points[i + 1], color);
      }
    }
  return stream.view();
}

test('cached CPU packing matches uncached reference and reports comparable timings', () => {
  const cache = new GeometryCache();
  const stream = new VertexStream();
  const frames = Array.from({ length: 60 }, (_, frame) =>
    Array.from({ length: 240 }, (_, i) => [
      i % 20,
      0.5,
      Math.floor(i / 20) + (i < 180 ? 0 : frame * 0.015),
      0.8,
      1,
      0.9,
      [0.3, 0.6, 0.8],
      i < 180 ? 0 : frame * 0.02,
      i % 3 === 0 ? 0.1 : 0,
    ]),
  );
  for (let i = 0; i < 10; i++) {
    reference(frames[i], i * 0.01);
    cached(frames[i], i * 0.01, cache, stream);
  }
  const times = { reference: [], cached: [] };
  for (let i = 10; i < frames.length; i++) {
    const start = performance.now();
    const expected = reference(frames[i], i * 0.01);
    times.reference.push(performance.now() - start);
    const next = performance.now();
    const actual = cached(frames[i], i * 0.01, cache, stream);
    times.cached.push(performance.now() - next);
    assert.deepEqual(actual, expected);
    assert.equal(cache.hits, 180);
    assert.equal(cache.misses, 60);
  }
  const p95 = (values) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
  console.log(
    'CPU_PACK_SAMPLE ' +
      JSON.stringify({
        boxes: 240,
        frames: 50,
        referenceP95: p95(times.reference),
        cachedP95: p95(times.cached),
        cacheHits: cache.hits,
        vertices: stream.vertices,
      }),
  );
});
