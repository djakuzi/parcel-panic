import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GeometryCache } from '../../.headless/engine/src/renderer/geometryCache.js';
import { ShapeCache } from '../../.headless/engine/src/renderer/shapeCache.js';
import { appendBox, appendDynamic } from '../../.headless/engine/src/renderer/packing.js';
import { VertexStream } from '../../.headless/engine/src/renderer/vertexStream.js';

const box = [1, 2, 3, 1.5, 0.8, 1, [0.2, 0.6, 0.9], 0.4, 0.1];

test('local mesh templates preserve transformed vertices and normals', () => {
  const shapes = new ShapeCache();
  const world = new GeometryCache();
  const expected = new VertexStream(true);
  const actual = new VertexStream(true);
  for (let i = 0; i < 96; i++) {
    const command = [...box];
    command[0] += Math.sin(i) * 5;
    command[2] += Math.cos(i) * 7;
    command[7] = i * 0.13;
    command[8] = i % 2 ? 0.1 : 0;
    expected.reset();
    actual.reset();
    world.begin();
    assert.equal(appendDynamic(actual, shapes, command), appendBox(expected, world, command));
    const a = actual.view();
    const b = expected.view();
    assert.equal(a.length, b.length);
    for (let j = 0; j < a.length; j++) assert.ok(Math.abs(a[j] - b[j]) <= 2e-6);
  }
  assert.equal(shapes.size, 2);
  assert.equal(shapes.misses, 2);
  assert.equal(shapes.hits, 94);
});

test('moving and recolored objects reuse shapes; animated dimensions are bounded', () => {
  const shapes = new ShapeCache();
  const original = shapes.get(box);
  const moved = [...box];
  moved[0] = 90;
  moved[7] = -1;
  moved[6] = [1, 0, 0];
  assert.equal(shapes.get(moved), original);
  for (let i = 0; i < 512; i++) {
    const command = [...box];
    command[3] = 2 + i * 0.001;
    shapes.get(command);
    assert.ok(shapes.size <= 128);
  }
  shapes.clear();
  assert.equal(shapes.size, 0);
  assert.equal(shapes.hits, 0);
  assert.equal(shapes.misses, 0);
});
