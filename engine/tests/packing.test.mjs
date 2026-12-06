import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GeometryCache } from '../../.headless/engine/src/renderer/geometryCache.js';
import { meshGeometry, shadowMesh } from '../../.headless/engine/src/renderer/mesh.js';
import {
  appendBox,
  appendShadow,
  frontFacing,
  outside,
  validRanges,
} from '../../.headless/engine/src/renderer/packing.js';
import { VertexStream } from '../../.headless/engine/src/renderer/vertexStream.js';

const box = [0, 1, 0, 2, 2, 2, [0.2, 0.5, 0.8], 0, 0.1];
const camera = { zoom: 1, offsetX: 0, offsetY: 0 };
const project = ([x, y, z]) => [0.86 * x - 0.51 * z, -0.34 * x - 0.57 * z + 0.75 * y];

test('backface culling agrees with the projected winding for rotated boxes', () => {
  for (const bevel of [0, 0.1]) {
    for (let i = 0; i < 32; i++) {
      const command = [...box];
      command[7] = (i * Math.PI) / 16;
      command[8] = bevel;
      const cache = new GeometryCache();
      const stream = new VertexStream(true);
      const expected = [];
      let discarded = 0;
      for (const face of meshGeometry(command)) {
        const [a, b, c] = face.points.map(project);
        const winding = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(winding) > 1e-7) assert.equal(frontFacing(face.normal), winding > 0);
        if (!frontFacing(face.normal)) {
          discarded += (face.points.length - 2) * 3;
          continue;
        }
        for (let j = 1; j < face.points.length - 1; j++) {
          for (const p of [face.points[0], face.points[j], face.points[j + 1]]) {
            expected.push(...p, ...command[6], 1, ...face.normal);
          }
        }
      }
      assert.equal(appendBox(stream, cache, command), discarded);
      assert.deepEqual(stream.view(), new Float32Array(expected));
      assert.ok(discarded > 0);
    }
  }
});

test('orthographic rejection is conservative at screen edges and camera offsets', () => {
  assert.equal(outside(box, camera, 0.08, 1.77), false);
  const distant = [...box];
  distant[0] = 100;
  assert.equal(outside(distant, camera, 0.08, 1.77), true);
  for (const yaw of [0, 0.5, 1.5]) {
    for (const x of [-30, -25, 0, 25, 30]) {
      for (const offsetX of [-0.3, 0, 0.3]) {
        const command = [...box];
        command[0] = x;
        command[7] = yaw;
        const view = { ...camera, offsetX };
        if (outside(command, view, 0.08, 1.77)) {
          const points = meshGeometry(command)
            .flatMap((face) => face.points)
            .map(project);
          const xs = points.map((p) => (p[0] * 0.08) / 1.77 + offsetX);
          const ys = points.map((p) => (p[1] + 0.7) * 0.08);
          const horizontal = xs.every((v) => v > 1) || xs.every((v) => v < -1);
          const vertical = ys.every((v) => v > 1) || ys.every((v) => v < -1);
          assert.ok(horizontal || vertical);
        }
      }
    }
  }
});

test('shadow template retains triangle order, alpha and unlit normals', () => {
  const shadow = { x: 3.2, z: -1.4, radiusX: 1.5, radiusZ: 0.7, opacity: 0.34 };
  const stream = new VertexStream(true);
  appendShadow(stream, shadow);
  const reference = shadowMesh(shadow).flat();
  assert.equal(stream.vertices, reference.length);
  const values = reference.flatMap((v) => [...v.point, 0.18, 0.24, 0.3, v.alpha, 0, 0, 0]);
  const expected = new Float32Array(values);
  const actual = stream.view();
  for (let i = 0; i < actual.length; i++) assert.ok(Math.abs(actual[i] - expected[i]) < 1e-6);
});

test('static hints preserve passes and reject invalid or overlapping ranges', () => {
  const floor = { start: 0, end: 10 };
  const objects = { start: 15, end: 25 };
  const ranges = [floor, objects];
  assert.equal(validRanges(ranges, 12, 40), ranges);
  const reject = (bad) => assert.deepEqual(validRanges(bad, 12, 40), []);
  reject([{ start: 0, end: 13 }]);
  reject([floor, { start: 9, end: 11 }]);
  reject([{ start: -1, end: 10 }]);
  reject([{ start: 20, end: 41 }]);
  reject([{ start: 1.5, end: 10 }]);
});
