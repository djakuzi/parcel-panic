import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_IDS,
  DT,
  EMPTY_INPUT,
  MATCH_DURATION,
  createWorld,
  getArena,
  movingPlatform,
  stationFault,
  step,
} from '../../.headless/game/src/index.js';

test('factory platform carries nearby robots and cargo only', () => {
  const w = createWorld(1, 'normal', 42, 'factory');
  const start = movingPlatform(w);
  const c = { ...w.parcels[0], x: -0.75, z: start.z, vx: 0, vz: 0 };
  const outside = { ...c, id: 100, x: -9, z: 3.5 };
  w.parcels = [c, outside];
  w.players[0].x = 0.75;
  w.players[0].z = start.z;
  w.spawn = 10;
  step(w, [EMPTY_INPUT]);
  const dx = movingPlatform(w).x - start.x;
  assert.ok(dx > 0);
  assert.ok(Math.abs(c.x - (-0.75 + dx)) < 1e-8);
  assert.ok(Math.abs(w.players[0].x - (0.75 + dx)) < 1e-8);
  assert.equal(outside.x, -9);
});

test('reactor scanner fault pauses progress and power pad or timeout restores it', () => {
  for (const count of [1, 2]) {
    const w = createWorld(count, 'normal', 42, 'reactor');
    const arena = getArena(w.arenaId);
    const scanner = arena.stations[0];
    const c = {
      ...w.parcels[0],
      kind: 'magnet',
      work: 0,
      x: scanner.x,
      z: scanner.z,
      vx: 0,
      vz: 0,
    };
    w.parcels = [c];
    w.spawn = 10;
    w.time = MATCH_DURATION - 25;
    step(w, [EMPTY_INPUT, EMPTY_INPUT]);
    assert.equal(stationFault(w).kind, 'magnet');
    assert.equal(stationFault(w).powered, false);
    assert.equal(c.work, 0);
    Object.assign(w.players[0], { x: arena.powerPad.x, z: arena.powerPad.z });
    for (let n = 0; n < 60; n++) step(w, [EMPTY_INPUT, EMPTY_INPUT]);
    assert.equal(stationFault(w).powered, true);
    assert.equal(c.work, 1);
    c.work = 0;
    Object.assign(w.players[0], arena.starts[0]);
    w.time = MATCH_DURATION - 32;
    step(w, [EMPTY_INPUT, EMPTY_INPUT]);
    assert.equal(stationFault(w), null);
    assert.ok(c.work > 0);
    w.time = MATCH_DURATION - 53;
    assert.equal(stationFault(w).kind, 'volatile');
  }
  const factory = createWorld(1, 'rookie', 42, 'factory');
  factory.time = MATCH_DURATION - 33;
  assert.equal(stationFault(factory).kind, 'packer');
  const original = createWorld(1, 'rookie', 42);
  original.time = factory.time;
  assert.equal(stationFault(original), null);
});

test('all static layouts have an open route to each station with the gate closed', () => {
  const grid = (p) => [Math.round(p.x * 2), Math.round(p.z * 2)];
  for (const id of ARENA_IDS) {
    const arena = getArena(id);
    const walls = [...arena.barriers, arena.gate];
    const margin = 0.8;
    const free = (gx, gz) => {
      const x = gx / 2;
      const z = gz / 2;
      return (
        Math.abs(x) <= arena.bounds.x - margin &&
        Math.abs(z) <= arena.bounds.z - margin &&
        walls.every(
          (wall) =>
            Math.abs(x - wall.x) > wall.halfX + margin ||
            Math.abs(z - wall.z) > wall.halfZ + margin,
        )
      );
    };
    for (const start of arena.starts) {
      const initial = grid(start);
      const queue = [initial];
      const seen = new Set([initial.join(',')]);
      assert.ok(free(...initial));
      for (let i = 0; i < queue.length; i++) {
        const [x, z] = queue[i];
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const next = [x + dx, z + dz];
          const key = next.join(',');
          if (seen.has(key) || !free(...next)) continue;
          seen.add(key);
          queue.push(next);
        }
      }
      for (const point of [
        ...arena.terminals,
        ...arena.stations,
        arena.packer,
        arena.powerPad,
        arena.switchPad,
        arena.handoffPad,
        ...(arena.controlPad ? [arena.controlPad] : []),
      ]) {
        assert.ok(seen.has(grid(point).join(',')), id + ': ' + JSON.stringify(point));
      }
    }
  }
});

test('every arena runs bounded seeded shifts with solo and duo inputs', () => {
  for (const id of ARENA_IDS) {
    for (const count of [1, 2]) {
      const w = createWorld(count, 'normal', 123, id);
      for (let n = 0; n < 7201 && w.status === 'running'; n++) {
        step(w, [
          {
            ...EMPTY_INPUT,
            x: Math.sin(n / 100),
            z: Math.cos(n / 200),
            grab: Math.floor(n / 120),
            dash: Math.floor(n / 150),
            stabilize: Math.floor(n / 200),
          },
          EMPTY_INPUT,
        ]);
        assert.ok(w.parcels.length <= 18);
        for (const body of [...w.players, ...w.parcels]) {
          assert.ok(Number.isFinite(body.x) && Number.isFinite(body.z));
          assert.ok(Math.abs(body.x) <= 11 && Math.abs(body.z) <= 7.5);
        }
      }
      assert.notEqual(w.status, 'running');
      assert.ok(w.time >= 0 && w.time <= MATCH_DURATION);
      assert.ok(w.integrity >= 0 && w.integrity <= 100);
      assert.ok(w.tick <= Math.ceil(MATCH_DURATION / DT) + 1);
    }
  }
});
