import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_IDS,
  getArena,
  createWorld,
  step,
  EMPTY_INPUT,
  DT,
} from '../../.headless/game/src/index.js';
test('seeded headless matches reproduce complete state and terminate', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const a = createWorld(2, 'rookie', 42),
    b = createWorld(2, 'rookie', 42);
  for (let i = 0; i < 7500; i++) {
    step(a, [EMPTY_INPUT, EMPTY_INPUT], DT);
    step(b, [EMPTY_INPUT, EMPTY_INPUT], DT);
  }
  assert.deepEqual(a, b);
  assert.notEqual(a.status, 'running');
  assert.ok(Number.isFinite(a.score));
});

test('arena layouts and flow zones are deterministic and work for solo and duo', () => {
  for (const id of ARENA_IDS) {
    for (const count of [1, 2]) {
      const a = createWorld(count, 'normal', 42, id);
      const b = createWorld(count, 'normal', 42, id);
      for (let i = 0; i < 180; i++) {
        step(a, [EMPTY_INPUT, EMPTY_INPUT]);
        step(b, [EMPTY_INPUT, EMPTY_INPUT]);
      }
      assert.deepEqual(a, b);
      assert.equal(a.arenaId, id);
      const arena = getArena(id);
      for (const p of a.players) {
        assert.ok(Math.abs(p.x) < arena.bounds.x);
        assert.ok(Math.abs(p.z) < arena.bounds.z);
      }
    }
  }
  for (const id of ['factory', 'reactor']) {
    const w = createWorld(1, 'normal', 42, id);
    const zone = getArena(id).flowZones[0];
    const c = { ...w.parcels[0], x: zone.x, z: zone.z, vx: 0, vz: 0 };
    w.parcels = [c];
    step(w, [EMPTY_INPUT]);
    assert.ok(c.vx * zone.ax + c.vz * zone.az > 0);
  }
});
