import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DT, EMPTY_INPUT, createWorld, getArena, step } from '../../.headless/game/src/index.js';
import { updateParcels } from '../../.headless/game/src/systems/parcels.js';
import { resolveCollisions } from '../../.headless/game/src/systems/collisions.js';

test('closed gates prevent grabs and release obstructed cargo on every arena', () => {
  for (const id of ['sector07', 'factory', 'reactor']) {
    const w = createWorld(1, 'normal', 42, id);
    const gate = getArena(id).gate;
    const p = w.players[0];
    const c = w.parcels[0];
    Object.assign(p, { x: gate.x, z: gate.z + 0.9, facingX: 0, facingZ: -1 });
    Object.assign(c, { x: gate.x, z: gate.z - 0.9, vx: 0, vz: 0 });
    w.parcels = [c];
    w.spawn = 10;
    step(w, [{ ...EMPTY_INPUT, grab: 1 }]);
    assert.equal(p.held, -1, id);
    w.gateTime = 3;
    step(w, [{ ...EMPTY_INPUT, grab: 2 }]);
    assert.equal(p.held, c.id, id);
    w.gateTime = 0;
    Object.assign(p, { x: gate.x, z: gate.z + 0.9 });
    Object.assign(c, { x: gate.x, z: gate.z - 0.9 });
    updateParcels(w, DT);
    assert.equal(p.held, -1, id);
  }
});

test('magnetic integration is independent of parcel array order', () => {
  const a = createWorld(1, 'normal', 42);
  a.parcels = [
    { ...a.parcels[0], kind: 'magnet', x: -1, z: 0, vx: 0, vz: 0 },
    { ...a.parcels[1], kind: 'standard', x: 1, z: 0, vx: 0, vz: 0 },
  ];
  const b = structuredClone(a);
  b.parcels.reverse();
  updateParcels(a, DT);
  updateParcels(b, DT);
  assert.deepEqual(a.parcels, b.parcels.reverse());
  assert.ok(a.parcels[1].vx < 0);
});

test('held cargo settles in front of a stationary robot', () => {
  const w = createWorld(1, 'normal', 42);
  const p = w.players[0];
  const c = w.parcels[0];
  Object.assign(p, { x: 0, z: 0, facingX: 1, facingZ: 0, held: c.id });
  Object.assign(c, { x: 2, z: 0, vx: 0, vz: 0 });
  w.parcels = [c];
  w.spawn = 10;
  for (let i = 0; i < 120; i++) step(w, [EMPTY_INPUT]);
  assert.equal(p.held, c.id);
  assert.ok(Math.abs(c.x - p.x - 1.17) < 0.05);
  assert.ok(Math.hypot(c.vx, c.vz) < 0.05);
});

test('crowded boundary keeps every rotated cargo inside the arena', () => {
  const w = createWorld(2, 'normal', 42);
  w.parcels = Array.from({ length: 10 }, (_, i) => ({
    ...w.parcels[0],
    id: i + 1,
    x: 10.1 + (i % 3) * 0.1,
    z: 1 + Math.floor(i / 3) * 0.3,
    angle: Math.PI / 4,
  }));
  for (let i = 0; i < 8; i++) resolveCollisions(w);
  const bounds = getArena(w.arenaId).bounds;
  for (const c of w.parcels) {
    const extent = 0.52 * (Math.abs(Math.cos(c.angle)) + Math.abs(Math.sin(c.angle)));
    assert.ok(Math.abs(c.x) + extent <= bounds.x + 1e-8);
    assert.ok(Math.abs(c.z) + extent <= bounds.z + 1e-8);
  }
});

test('normal dash and high-speed cargo do not cross a closed gate', () => {
  for (const id of ['sector07', 'factory', 'reactor']) {
    const w = createWorld(1, 'normal', 42, id);
    const gate = getArena(id).gate;
    const p = w.players[0];
    const c = w.parcels[0];
    w.parcels = [];
    w.spawn = 10;
    Object.assign(p, { x: gate.x, z: gate.z + 1.4, facingX: 0, facingZ: -1 });
    for (let i = 0; i < 24; i++) step(w, [{ ...EMPTY_INPUT, z: -1, dash: 1 }]);
    assert.ok(p.z >= gate.z + gate.halfZ + 0.44, id);
    Object.assign(p, { x: 8, z: 3 });
    Object.assign(c, { x: gate.x, z: gate.z + 1.2, vx: 0, vz: -13 });
    w.parcels = [c];
    for (let i = 0; i < 20; i++) step(w, [EMPTY_INPUT]);
    assert.ok(c.z >= gate.z + gate.halfZ + 0.51, id);
  }
});

test('two operators retain a heavy parcel while moving in the same direction', () => {
  const w = createWorld(2, 'normal', 42);
  const c = { ...w.parcels[0], kind: 'heavy', x: 0, z: 1.4, vx: 0, vz: 0 };
  w.parcels = [c];
  w.spawn = 10;
  Object.assign(w.players[0], { x: -1, z: 0, facingX: 0, facingZ: 1 });
  Object.assign(w.players[1], { x: 1, z: 0, facingX: 0, facingZ: 1 });
  const input = { ...EMPTY_INPUT, grab: 1, z: 1 };
  for (let i = 0; i < 45; i++) step(w, [input, input]);
  assert.equal(w.players[0].held, c.id);
  assert.equal(w.players[1].held, c.id);
  assert.ok(c.assists & 2);
  assert.ok(c.z > 3);
});
