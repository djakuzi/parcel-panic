import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contact, solveContact } from '../../.headless/engine/src/index.js';

const body = (x, z, vx = 0, vz = 0) => ({ x, z, vx, vz });
const box = { halfX: 0.5, halfZ: 0.5 };
const circle = { radius: 0.45 };

test('box contacts include corners that old circular cargo missed', () => {
  const a = body(0, 0);
  const b = body(0.9, 0.9);
  assert.ok(contact(a, box, b, box));
  for (let i = 0; i < 5; i++) solveContact(a, box, 1, b, box, 1);
  assert.ok((contact(a, box, b, box)?.penetration ?? 0) < 0.003);
});

test('robot against box corner resolves in the correct direction', () => {
  const a = body(0.7, 0.7, -2, -2);
  const b = body(0, 0);
  const before = Math.hypot(a.x - b.x, a.z - b.z);
  solveContact(a, circle, 1, b, box, 0);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > before);
  assert.ok(a.vx >= 0 && a.vz >= 0);
  assert.deepEqual(b, body(0, 0));
});

test('coincident circle and crate resolve without NaN', () => {
  const a = body(0, 0);
  const b = body(0, 0);
  for (let i = 0; i < 5; i++) solveContact(a, circle, 1, b, box, 1);
  assert.ok(Object.values(a).every(Number.isFinite));
  assert.ok((contact(a, circle, b, box)?.penetration ?? 0) < 0.003);
});
