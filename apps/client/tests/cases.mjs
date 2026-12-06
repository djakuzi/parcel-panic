import assert from 'node:assert/strict';
import { inviteUrl, parseInvite } from '../dist/src/apps/client/src/match/session/invite.js';
import { projectHud } from '../dist/src/apps/client/src/match/session/hud.js';
import { normalizeSettings } from '../dist/src/apps/client/src/app/domain/settings/preferences.js';
import { integrate } from '../dist/src/engine/src/physics/body.js';
import { bound, collide } from '../dist/src/engine/src/physics/collision.js';
import { blendBody } from '../dist/src/engine/src/interpolation/blendBody.js';
import { FixedStep } from '../dist/src/engine/src/loop/fixedStep.js';
import { MatchEffects } from '../dist/src/apps/client/src/match/presentation/effects.js';
import { MatchFeedback } from '../dist/src/apps/client/src/match/presentation/feedback.js';
import { FrameStats } from '../dist/src/apps/client/src/match/runtime/frameStats.js';
import { AdaptiveResolution } from '../dist/src/apps/client/src/match/runtime/adaptiveResolution.js';
import { findGrabTarget } from '../dist/src/game/src/mechanics/grab.js';
import { meshBox, shadowMesh } from '../dist/src/engine/src/renderer/mesh.js';
import { buildScene } from '../dist/src/apps/client/src/match/presentation/scene.js';
import { cargoModel } from '../dist/src/apps/client/src/match/presentation/cargoVisuals.js';
import {
  ARENA_VISUALS,
  perimeterDecor,
} from '../dist/src/apps/client/src/match/presentation/arenaVisuals.js';
import { KeyboardInput } from '../dist/src/apps/client/src/core/input/keyboard.js';
import { stored, store } from '../dist/src/apps/client/src/core/platform/tool/storage/index.js';
import { TrysteroTransport } from '../dist/src/apps/client/src/core/network/adapters/trystero/index.js';
import { STATIONS, GATE, SWITCH, PACKER, POWER_PAD } from '../dist/src/game/src/scenes/sector07.js';
import { DT } from '../dist/src/game/src/config/game.js';
import { EMPTY_INPUT } from '../dist/src/game/src/entities/player.js';
import { TERMINALS } from '../dist/src/game/src/scenes/sector07.js';
import { createWorld } from '../dist/src/game/src/world/createWorld.js';
import { step } from '../dist/src/game/src/world/step.js';
import {
  interpolate,
  SnapshotInterpolator,
} from '../dist/src/apps/client/src/match/synchronization/interpolate.js';
import { GpuTimer } from '../dist/src/engine/src/renderer/gpuTimer.js';
import { nextStation, shiftStars, damageFragile } from '../dist/src/game/src/systems/orders.js';
import { updateProcessing } from '../dist/src/game/src/systems/processing.js';
import { spawnParcel } from '../dist/src/game/src/systems/spawn.js';
import { Network } from '../dist/src/apps/client/src/match/network/session.js';
import { decode, validWorld } from '../dist/src/apps/client/src/match/network/protocol.js';
import {
  advanceAuthoritative,
  neutralInput,
} from '../dist/src/apps/client/src/match/authority/authoritative.js';
import { ARENA_IDS, getArena } from '../dist/src/game/src/scenes/arenas.js';
import { movingPlatform, stationFault } from '../dist/src/game/src/scenes/dynamics.js';
import {
  achievements,
  canSelectArena,
  levelOf,
  normalizeProfile,
  recordShift,
} from '../dist/src/apps/client/src/app/domain/progression/profile.js';
const make = () => createWorld(1, 'rookie', 42);
const idle = () => ({ ...EMPTY_INPUT });
const parcel = (kind, target = 0) => ({
  id: 55,
  kind,
  target,
  x: 0,
  z: 0,
  vx: 0,
  vz: 0,
  heat: 0,
  age: 0,
  angle: 0,
  spin: 0,
  work: ['magnet', 'volatile', 'reactor', 'fragile'].includes(kind) ? 0 : 1,
  deadline: 0,
  damage: 0,
  carrier: -1,
  assists: 0,
});
const shift = {
  arenaId: 'sector07',
  difficulty: 'rookie',
  mode: 'solo',
  won: true,
  stars: 1,
  delivered: 6,
  quota: 6,
  score: 800,
  integrity: 100,
  expressDelivered: 0,
  teamDelivered: 0,
  complexDelivered: 0,
};

export const cases = [
  [
    'all cargo models have distinct silhouettes and independent destination markings',
    () => {
      const signatures = new Set();
      const kinds = ['standard', 'heavy', 'magnet', 'volatile', 'slippery', 'reactor', 'fragile'];
      for (const kind of kinds) {
        const c = parcel(kind);
        const saved = structuredClone(c);
        const model = cargoModel(c, 0, nextStation(c));
        signatures.add(JSON.stringify(model.map((b) => b.slice(0, 6))));
        assert.ok(model.length <= 14);
        const r = kind === 'heavy' ? 0.75 : 0.52;
        for (const b of model) {
          assert.ok(b.slice(0, 6).every(Number.isFinite));
          assert.ok(b.slice(3, 6).every((v) => v > 0));
          assert.ok(Math.abs(b[0] - c.x) + b[3] / 2 <= r + 0.045);
          assert.ok(Math.abs(b[2] - c.z) + b[5] / 2 <= r + 0.045);
          assert.ok(b[1] - b[4] / 2 >= -0.01);
        }
        const other = cargoModel({ ...c, target: 2 }, 0, nextStation(c));
        assert.deepEqual(model[0], other[0]);
        assert.notDeepEqual(model[2][6], other[2][6]);
        assert.equal(other.length, model.length + 2);
        assert.deepEqual(c, saved);
      }
      assert.equal(signatures.size, kinds.length);
    },
  ],
  [
    'entrance belt stays in ground pass and backdrop follows arena',
    () => {
      for (const id of ARENA_IDS) {
        const w = createWorld(2, 'normal', 42, id);
        const scene = buildScene(w, 0);
        const range = scene.staticRanges[0];
        assert.deepEqual(scene.background, ARENA_VISUALS[id].background);
        const floor = scene.boxes.slice(range.start, range.end);
        assert.ok(floor.some((b) => b[0] === 0 && b[2] === 5.9 && b[3] === 20.1));
        const ground = scene.boxes.slice(0, scene.groundCount);
        assert.ok(ground.some((b) => b[2] === 6.54 && b[4] === 0.035));
        assert.ok(range.end <= scene.groundCount);
      }
    },
  ],
  [
    'arena visual themes retain static buffers and keep decorations outside play',
    () => {
      const floors = new Set();
      for (const id of ARENA_IDS) {
        const w = createWorld(2, 'normal', 42, id);
        const saved = structuredClone(w);
        const a = buildScene(w, 0);
        const b = buildScene(w, 1);
        const decor = perimeterDecor(id);
        const objects = a.staticRanges[1];
        floors.add(ARENA_VISUALS[id].floor.join(','));
        assert.deepEqual(a.boxes[3][6], ARENA_VISUALS[id].floor);
        assert.deepEqual(a.boxes.slice(objects.start, objects.start + decor.length), decor);
        assert.ok(decor.length <= 18);
        assert.ok(decor.every((box) => box[2] + box[5] / 2 < -getArena(id).bounds.z));
        assert.deepEqual(a.staticRanges, b.staticRanges);
        for (const r of a.staticRanges) {
          assert.deepEqual(a.boxes.slice(r.start, r.end), b.boxes.slice(r.start, r.end));
        }
        assert.deepEqual(w, saved);
      }
      assert.equal(floors.size, 3);
    },
  ],
  [
    'action effects are bounded, motion-aware and neutral for mixed deliveries',
    () => {
      const w = make();
      const fx = new MatchEffects();
      const p = w.players[0];
      const c = { ...parcel('fragile'), work: 0 };
      w.parcels = [c, { ...parcel('standard'), id: 56 }];
      assert.deepEqual(fx.update(w, 0), []);
      w.tick++;
      p.held = c.id;
      assert.equal(fx.update(w, 0.1).length, 6);
      assert.equal(fx.update(w, 0.1).length, 6);
      assert.deepEqual(fx.update(w, 0.2, true), []);
      w.tick++;
      p.stabilize++;
      assert.deepEqual(fx.update(w, 0.3), []);
      w.tick++;
      p.stabilize++;
      p.energy -= 20;
      c.damage += 0.1;
      assert.equal(fx.update(w, 0.4).length, 12);
      w.tick++;
      c.work = 1;
      assert.equal(fx.update(w, 0.5).length, 18);
      for (let i = 0; i < 30; i++) {
        w.tick++;
        c.damage += 0.01;
        assert.ok(fx.update(w, 0.55 + i * 0.001).length <= 108);
      }
      assert.deepEqual(fx.update(w, 1.4), []);
      p.held = -1;
      w.tick++;
      fx.update(w, 1.5, true);
      w.tick++;
      w.parcels = [];
      w.delivered++;
      const mixed = fx.update(w, 1.6);
      assert.equal(mixed.length, 18);
      assert.ok(mixed.every((box) => box[6].join(',') === '0.85,0.82,0.68'));
      fx.reset();
      assert.deepEqual(fx.update(w, 1.7), []);
    },
  ],
  [
    'equipment, dispatch and actual cargo damage produce edge-triggered audio cues',
    () => {
      const w = createWorld(2, 'normal', 42, 'factory');
      const arena = getArena(w.arenaId);
      const c = { ...parcel('fragile'), work: 0.4 };
      w.parcels = [c];
      const fx = new MatchFeedback();
      assert.deepEqual(fx.update(w, 0), []);
      Object.assign(w.players[1], arena.controlPad);
      w.tick++;
      assert.deepEqual(fx.update(w, 0), ['control']);
      assert.deepEqual(fx.update(w, 0), []);
      w.tick++;
      w.time = 95;
      c.damage = 0.1;
      assert.deepEqual(fx.update(w, 0), ['dispatch', 'impact']);
      w.tick++;
      assert.deepEqual(fx.update(w, 0), []);
      w.players[0].held = c.id;
      assert.equal(projectHud(w, 'host', false).cargoProgress, '40%');
      c.work = 1;
      assert.equal(projectHud(w, 'host', false).cargoProgress, '');
    },
  ],
  [
    'arena controls and dispatch window project from authoritative world',
    () => {
      const w = createWorld(2, 'normal', 42, 'factory');
      const arena = getArena(w.arenaId);
      const before = buildScene(w, 0);
      assert.match(projectHud(w, 'host', false).equipment, /вправо/);
      Object.assign(w.players[1], arena.controlPad);
      const after = buildScene(w, 0);
      assert.match(projectHud(w, 'guest', false).equipment, /влево/);
      assert.notDeepEqual(after.boxes, before.boxes);
      w.time = 95;
      assert.match(projectHud(w, 'host', false).dispatch, /80 · 5 с/);
      Object.assign(w.players[0], arena.switchPad);
      Object.assign(w.players[1], arena.powerPad);
      assert.match(projectHud(w, 'host', false).operation, /Синхронизация/);
      Object.assign(w.players[0], arena.handoffPad);
      assert.match(projectHud(w, 'host', false).operation, /Зона передачи/);
      assert.equal(projectHud(make(), 'solo', false).equipment, '');
    },
  ],
  [
    'priority chain HUD and scene follow the current stage without mutating snapshots',
    () => {
      const w = createWorld(2, 'normal', 42, 'reactor');
      w.parcels = [];
      w.nextId = 7;
      spawnParcel(w);
      const c = w.parcels[0];
      w.players[0].held = c.id;
      const before = structuredClone(w);
      const hud = projectHud(w, 'host', false);
      assert.match(hud.chain, /#7 · 0\/3 · Сканер → Охладитель → Упаковщик/);
      assert.equal(hud.held, 'Приоритет · Сканер');
      const scene = buildScene(w, 0);
      assert.deepEqual(w, before);
      const fx = new MatchFeedback();
      assert.deepEqual(fx.update(w, 0), []);
      w.tick++;
      c.work = 1 / 3;
      assert.equal(projectHud(w, 'host', false).held, 'Приоритет · Охладитель');
      assert.match(projectHud(w, 'guest', false).chain, /1\/3 · Охладитель/);
      assert.deepEqual(fx.update(w, 0), ['processed']);
      assert.notDeepEqual(buildScene(w, 0).boxes, scene.boxes);
      w.tick++;
      c.work = 2 / 3;
      assert.equal(projectHud(w, 'host', false).held, 'Приоритет · Упаковщик');
      assert.deepEqual(fx.update(w, 0), ['processed']);
      w.tick++;
      c.work = 1;
      assert.match(projectHud(w, 'guest', false).chain, /3\/3/);
      assert.deepEqual(fx.update(w, 0), ['processed']);
      assert.equal(projectHud(make(), 'solo', false).chain, '');
    },
  ],
  [
    'snapshot interpolation retains authoritative data and skips settled snapshots',
    () => {
      const a = createWorld(2, 'normal', 42);
      const b = structuredClone(a);
      b.parcels.reverse();
      b.parcels[0].x += 2;
      b.parcels[0].angle += 0.2;
      b.players[1].energy = 40;
      const saved = structuredClone(b);
      const interpolator = new SnapshotInterpolator();
      const prior = a.parcels.find((p) => p.id === b.parcels[0].id);
      const half = interpolator.sample(a, b, 0.5);
      assert.equal(half.parcels[0].x, prior.x + 1);
      assert.equal(half.players[1], b.players[1]);
      assert.equal(interpolator.sample(a, b, 1), b);
      assert.deepEqual(b, saved);
      const next = structuredClone(b);
      next.parcels[0].x += 4;
      assert.equal(interpolator.sample(b, next, 0.5).parcels[0].x, b.parcels[0].x + 2);
      interpolator.reset();
      assert.equal(interpolator.sample(b, b, 0.5), b);
    },
  ],
  [
    'optional GPU timer never blocks and bounds outstanding queries',
    () => {
      let available = false;
      let disjoint = false;
      let created = 0;
      let deleted = 0;
      const ext = {
        TIME_ELAPSED_EXT: 1,
        QUERY_RESULT_EXT: 2,
        QUERY_RESULT_AVAILABLE_EXT: 3,
        GPU_DISJOINT_EXT: 4,
        createQueryEXT: () => ({ id: ++created }),
        deleteQueryEXT: () => deleted++,
        beginQueryEXT: () => {},
        endQueryEXT: () => {},
        getQueryObjectEXT: (_query, key) => (key === 3 ? available : 2500000),
      };
      const timer = new GpuTimer({
        getExtension: () => ext,
        isContextLost: () => false,
        getParameter: () => disjoint,
      });
      for (let i = 0; i < 120; i++) {
        timer.begin();
        timer.end();
      }
      assert.equal(created, 4);
      assert.equal(timer.metrics().gpuPending, 4);
      assert.equal(timer.metrics().gpuMs, null);
      available = true;
      timer.begin();
      timer.end();
      assert.equal(timer.metrics().gpuMs, 2.5);
      assert.equal(timer.metrics().gpuSamples, 4);
      disjoint = true;
      timer.begin();
      assert.equal(timer.metrics().gpuMs, null);
      assert.equal(timer.metrics().gpuPending, 0);
      assert.equal(deleted, created);
      const unsupported = new GpuTimer({ getExtension: () => null });
      unsupported.begin();
      unsupported.end();
      assert.equal(unsupported.metrics().gpuSupported, false);
      assert.equal(unsupported.metrics().gpuMs, null);
    },
  ],
  [
    'adaptive resolution is bounded and recovers with asymmetric hysteresis',
    () => {
      const resolution = new AdaptiveResolution();
      const slow = { fps: 30, frameP95: 42, drawP95: 8 };
      const fast = { fps: 60, frameP95: 18, drawP95: 6 };
      const middle = { fps: 54, frameP95: 22, drawP95: 6 };
      assert.equal(resolution.scale, 1);
      assert.equal(resolution.observe(slow), false);
      resolution.observe(middle);
      assert.equal(resolution.observe(slow), false);
      assert.equal(resolution.observe(slow), true);
      assert.equal(resolution.scale, 0.85);
      for (let i = 0; i < 12; i++) resolution.observe(slow);
      assert.equal(resolution.scale, 0.6);
      for (let i = 0; i < 4; i++) resolution.observe(fast);
      assert.equal(resolution.scale, 0.6);
      assert.equal(resolution.observe(fast), true);
      assert.equal(resolution.scale, 0.7);
      for (let i = 0; i < 20; i++) resolution.observe(fast);
      assert.equal(resolution.scale, 1);
      resolution.observe(slow);
      resolution.observe(slow);
      resolution.reset();
      assert.equal(resolution.scale, 1);
    },
  ],
  [
    'grab target is shared with HUD and does not indicate cargo behind a closed gate',
    () => {
      const w = make();
      const p = w.players[0];
      const c = { ...parcel('standard'), x: GATE.x, z: GATE.z - 0.9 };
      Object.assign(p, { x: GATE.x, z: GATE.z + 0.9 });
      w.parcels = [c];
      assert.equal(findGrabTarget(w, p), undefined);
      assert.match(projectHud(w, 'solo', false).held, /Подойдите/);
      w.gateTime = 3;
      assert.equal(findGrabTarget(w, p), c);
      assert.match(projectHud(w, 'solo', false).held, /доступный груз/);
    },
  ],
  [
    'sound cues represent observed actions, not repeated snapshots or new shifts',
    () => {
      const w = make();
      const p = w.players[0];
      const c = { ...parcel('magnet'), work: 0 };
      w.parcels = [c];
      const feedback = new MatchFeedback();
      assert.deepEqual(feedback.update(w, 0), []);
      w.tick++;
      p.held = c.id;
      p.cooldown = 0.75;
      assert.deepEqual(feedback.update(w, 0), ['grab', 'dash']);
      assert.deepEqual(feedback.update(w, 0), []);
      w.tick++;
      p.held = -1;
      c.work = 1;
      assert.deepEqual(feedback.update(w, 0), ['release', 'processed']);
      feedback.reset();
      assert.deepEqual(feedback.update(w, 0), []);
    },
  ],
  [
    'frame sampler reports observed FPS and p95 without counting tab gaps',
    () => {
      const stats = new FrameStats();
      assert.equal(stats.add(0, 3), null);
      let sample;
      for (let i = 1; i <= 50; i++) sample = stats.add(i * 20, 3);
      assert.deepEqual(sample, { fps: 50, frameP95: 20, drawP95: 3 });
      assert.equal(stats.add(7000, 4), null);
      assert.equal(stats.add(7020, 4), null);
      stats.reset();
      assert.equal(stats.add(8000, 2), null);
    },
  ],
  [
    'progression rewards first win and unlocks both arenas at fixed thresholds',
    () => {
      const initial = normalizeProfile(null);
      assert.equal(levelOf(initial.xp), 1);
      assert.ok(canSelectArena(initial, 'sector07'));
      assert.equal(canSelectArena(initial, 'factory'), false);
      const first = recordShift(initial, shift);
      assert.equal(initial.xp, 0);
      assert.equal(first.reward.xp, 100);
      assert.equal(first.reward.level, 2);
      assert.deepEqual(first.reward.unlocked, ['factory']);
      assert.deepEqual(first.reward.achievements, ['Первая победа']);
      assert.equal(first.profile.records.sector07.stars, 1);
      const second = recordShift(first.profile, {
        ...shift,
        arenaId: 'factory',
        mode: 'duo',
        stars: 3,
        teamDelivered: 2,
      });
      assert.equal(second.reward.xp, 140);
      assert.equal(second.reward.level, 3);
      assert.deepEqual(second.reward.unlocked, ['reactor']);
      assert.deepEqual(second.reward.achievements, ['Идеальная смена']);
      assert.equal(second.profile.solo, 1);
      assert.equal(second.profile.duo, 1);
      assert.equal(second.profile.team, 2);
      const restored = normalizeProfile(JSON.parse(JSON.stringify(second.profile)));
      assert.deepEqual(restored, second.profile);
      const third = recordShift(second.profile, { ...shift, arenaId: 'reactor' });
      assert.ok(achievements(third.profile).find((a) => a.name === 'Все сектора').earned);
    },
  ],
  [
    'progression keeps records and does not award idle losses or repeat achievements',
    () => {
      const first = recordShift(normalizeProfile(null), { ...shift, stars: 3 });
      const second = recordShift(first.profile, {
        ...shift,
        won: false,
        stars: 0,
        delivered: 0,
        score: 0,
      });
      assert.equal(second.reward.xp, 0);
      assert.equal(second.reward.newRecord, false);
      assert.deepEqual(second.reward.achievements, []);
      assert.equal(second.profile.records.sector07.stars, 3);
      assert.equal(second.profile.records.sector07.score, 800);
      assert.equal(second.profile.wins, 1);
      assert.equal(second.profile.shifts, 2);
      const loss = recordShift(second.profile, {
        ...shift,
        won: false,
        stars: 0,
        delivered: 2,
      });
      assert.equal(loss.reward.xp, 10);
    },
  ],
  [
    'progression normalizes malformed and unknown-version saves',
    () => {
      const profile = normalizeProfile({
        version: 1,
        xp: Infinity,
        shifts: 1,
        solo: 12,
        duo: -4,
        wins: 9,
        records: { factory: { score: 'bad', stars: 99, shifts: 2, wins: 8 } },
      });
      assert.equal(profile.xp, 0);
      assert.equal(profile.solo, 1);
      assert.equal(profile.duo, 0);
      assert.equal(profile.wins, 1);
      assert.deepEqual(profile.records.factory, { score: 0, stars: 3, shifts: 2, wins: 2 });
      assert.deepEqual(normalizeProfile({ version: 99, xp: 1000 }), normalizeProfile(null));
    },
  ],
  [
    'platform and station faults are reconstructed from authoritative snapshots',
    () => {
      const factory = createWorld(2, 'normal', 42, 'factory');
      factory.time = 117;
      const msg = decode(JSON.stringify({ v: 5, type: 'state', world: factory, paused: false }));
      assert.deepEqual(movingPlatform(msg.world), movingPlatform(factory));
      const reactor = createWorld(2, 'normal', 42, 'reactor');
      reactor.time = 95;
      assert.ok(validWorld(reactor));
      assert.equal(stationFault(reactor).kind, 'magnet');
      assert.match(projectHud(reactor, 'guest', false).fault, /Сканер.*сбой/);
      assert.equal(
        projectHud(reactor, 'guest', false).fault,
        projectHud(reactor, 'host', false).fault,
      );
      Object.assign(reactor.players[0], getArena('reactor').powerPad);
      assert.match(projectHud(reactor, 'guest', false).fault, /резервное питание/);
    },
  ],
  [
    'all arenas render, serialize and keep the selected arena on the HUD',
    () => {
      for (const id of ARENA_IDS) {
        const w = createWorld(2, 'normal', 42, id);
        assert.ok(validWorld(w));
        assert.equal(projectHud(w, 'guest', false).arena, getArena(id).name);
        assert.ok(buildScene(w, 0, 1).boxes.length > 0);
        const message = decode(JSON.stringify({ v: 5, type: 'state', world: w, paused: false }));
        assert.equal(message.world.arenaId, id);
      }
      const invalid = { ...createWorld(2), arenaId: 'unknown' };
      assert.equal(validWorld(invalid), false);
      assert.equal(decode(JSON.stringify({ v: 4, type: 'lobby' })), null);
    },
  ],
  [
    'app invite links preserve base path and legacy hash',
    () => {
      const code = 'a'.repeat(24);
      assert.equal(parseInvite('#room=' + code), code);
      assert.equal(parseInvite('#room=bad'), null);
      assert.equal(
        inviteUrl('https://example.test/parcel-panic/', code),
        'https://example.test/parcel-panic/#room=' + code,
      );
    },
  ],
  [
    'app HUD is a detached scalar snapshot of world',
    () => {
      const w = make();
      const hud = projectHud(w, 'solo', false);
      assert.equal(hud.quota, '0/6');
      assert.equal(hud.time, '02:00');
      w.time = 30;
      w.players[0].energy = 50;
      assert.equal(hud.time, '02:00');
      assert.equal(hud.energyWidth, '100%');
      assert.equal(projectHud(w, 'solo', false).energyWidth, '50%');
    },
  ],
  [
    'app settings normalize invalid stored data',
    () => {
      assert.deepEqual(normalizeSettings(null), { quality: 1.5, sound: true, adaptive: true });
      assert.deepEqual(normalizeSettings({ quality: 1, sound: false, adaptive: false }), {
        quality: 1,
        sound: false,
        adaptive: false,
      });
      assert.deepEqual(normalizeSettings({ quality: 3, sound: 'bad', adaptive: 'bad' }), {
        quality: 1.5,
        sound: true,
        adaptive: true,
      });
    },
  ],
  [
    'game authoritative session drops stale movement and keeps action counters',
    () => {
      const w = createWorld(2, 'rookie', 42);
      const p = w.players[1];
      p.grab = 3;
      p.dash = 4;
      p.stabilize = 5;
      assert.deepEqual(neutralInput(p), { x: 0, z: 0, grab: 3, dash: 4, stabilize: 5 });
      advanceAuthoritative(w, new FixedStep(DT), DT, idle(), { ...idle(), x: 1 }, 350);
      assert.equal(w.tick, 1);
      assert.equal(p.grab, 3);
      assert.equal(p.dash, 4);
      assert.equal(p.stabilize, 5);
      assert.equal(p.energy, 100);
    },
  ],
  [
    'game delivery takes precedence over timeout when quota is reached on the last tick',
    () => {
      const w = make();
      w.time = DT;
      w.delivered = w.quota - 1;
      w.parcels = [{ ...parcel('standard'), x: TERMINALS[0].x, z: TERMINALS[0].z }];
      step(w, [idle()]);
      assert.equal(w.time, 0);
      assert.equal(w.status, 'won');
      assert.equal(w.score, 100);
    },
  ],
  [
    'engine fixed step accumulates time, caps updates and resets',
    () => {
      const loop = new FixedStep(0.125, 2);
      let count = 0;
      const update = () => count++;
      loop.advance(0.0625, update);
      assert.equal(count, 0);
      loop.advance(0.0625, update);
      assert.equal(count, 1);
      loop.advance(0.5, update);
      assert.equal(count, 3);
      loop.advance(0, update);
      assert.equal(count, 5);
      loop.advance(0.0625, update);
      loop.reset();
      loop.advance(0.0625, update);
      assert.equal(count, 5);
    },
  ],
  [
    'engine physics integrates, bounds and resolves collisions without game types',
    () => {
      const a = { x: 0, z: 0, vx: 2, vz: 0 };
      integrate(a, 0.5);
      assert.equal(a.x, 1);
      bound(a, 0.5, { x: 1, z: 1 });
      assert.equal(a.x, 0.5);
      assert.equal(a.vx, -0.7);
      const b = { x: 1, z: 0, vx: -1, vz: 0 };
      collide(a, b, 0.5, 0.5, 1, 1);
      assert.equal(b.x - a.x, 1);
      assert.ok(a.vx < b.vx);
    },
  ],
  [
    'engine interpolation preserves current properties without mutating snapshots',
    () => {
      const a = { x: 0, z: 2, vx: 1, vz: 0, extra: 0 };
      const b = { x: 4, z: 0, vx: 3, vz: 2, extra: 1 };
      assert.deepEqual(blendBody(a, b, 0.5), { ...b, x: 2, z: 1 });
      assert.equal(a.x, 0);
      assert.equal(b.x, 4);
      assert.equal(blendBody(undefined, b, 0.5), b);
    },
  ],
  [
    'game presentation produces deterministic neutral box commands',
    () => {
      const w = make();
      const before = structuredClone(w);
      const scene = buildScene(w, 0);
      assert.deepEqual(buildScene(w, 0), scene);
      for (const id of ['sector07', 'factory', 'reactor']) {
        const world = createWorld(1, 'normal', 42, id);
        const first = buildScene(world, 0);
        const next = buildScene(world, 1);
        assert.deepEqual(first.staticRanges, next.staticRanges);
        for (const range of first.staticRanges) {
          assert.deepEqual(
            first.boxes.slice(range.start, range.end),
            next.boxes.slice(range.start, range.end),
          );
        }
      }
      assert.deepEqual(w, before);
      assert.ok(scene.groundCount > 0 && scene.groundCount < scene.boxes.length);
      assert.ok(
        scene.boxes.every((box) => box.length >= 7 && box.length <= 9 && box[6].length === 3),
      );
      assert.ok(buildScene(null, 0).boxes.length > 0);
      assert.ok(scene.boxes.some((box) => box.length === 9 && box[8] > 0));
      assert.ok(scene.shadows.length >= w.players.length + w.parcels.length);
      assert.equal(scene.camera.offsetX, 0);
      assert.ok(buildScene(null, 0).camera.offsetX > 0);
    },
  ],
  [
    'core keyboard clears on blur, visibility, keyup and dispose',
    () => {
      const source = new EventTarget();
      const doc = new EventTarget();
      let changes = 0;
      const keyboard = new KeyboardInput(
        (event) => keyboard.press(event.code),
        () => changes++,
        source,
        doc,
      );
      const key = (type) => Object.assign(new Event(type), { code: 'KeyW' });
      source.dispatchEvent(key('keydown'));
      assert.equal(keyboard.has('KeyW'), true);
      source.dispatchEvent(key('keyup'));
      assert.equal(keyboard.has('KeyW'), false);
      source.dispatchEvent(key('keydown'));
      source.dispatchEvent(new Event('blur'));
      assert.equal(keyboard.has('KeyW'), false);
      source.dispatchEvent(key('keydown'));
      doc.dispatchEvent(new Event('visibilitychange'));
      assert.equal(keyboard.has('KeyW'), false);
      assert.equal(changes, 1);
      keyboard.dispose();
      source.dispatchEvent(key('keydown'));
      doc.dispatchEvent(new Event('visibilitychange'));
      assert.equal(keyboard.has('KeyW'), false);
      assert.equal(changes, 1);
    },
  ],
  [
    'core storage handles unavailable or invalid persisted values',
    () => {
      const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
      const data = new Map();
      try {
        Object.defineProperty(globalThis, 'localStorage', {
          configurable: true,
          value: {
            getItem: (key) => data.get(key) ?? null,
            setItem: (key, value) => data.set(key, value),
          },
        });
        assert.deepEqual(stored('settings', { sound: true }), { sound: true });
        store('settings', { sound: false });
        assert.deepEqual(stored('settings', {}), { sound: false });
        data.set('settings', '{invalid');
        assert.equal(stored('settings', 42), 42);
        Object.defineProperty(globalThis, 'localStorage', {
          configurable: true,
          get: () => {
            throw Error('storage unavailable');
          },
        });
        assert.equal(stored('settings', 42), 42);
        assert.doesNotThrow(() => store('settings', 1));
      } finally {
        if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
        else delete globalThis.localStorage;
      }
    },
  ],
  [
    'core transport is protocol-neutral and ignores callbacks after close',
    async () => {
      const sent = [];
      const received = [];
      let receive;
      let left = 0;
      const transport = new TrysteroTransport(
        {
          appId: 'test',
          identity: 'none',
          password: 'test',
          maxReceiveBytes: 1024,
          maxUsers: 2,
        },
        'room',
        'channel',
        async () => () => ({
          makeAction: (name) => {
            assert.equal(name, 'channel');
            return {
              send: async (data, target) => sent.push([data, target]),
              onMessage: (callback) => {
                receive = callback;
              },
            };
          },
          onPeerJoin: () => {},
          onPeerLeave: () => {},
          onError: () => {},
          leave: async () => {
            left++;
          },
        }),
      );
      await transport.connect({
        message: (raw, peer) => received.push([raw, peer]),
        joined: () => {},
        left: () => {},
        error: () => {},
      });
      assert.equal(transport.isOpen, true);
      await transport.send('arbitrary text', 'peer');
      receive('raw message', { peerId: 'peer' });
      assert.deepEqual(sent, [['arbitrary text', { target: 'peer' }]]);
      assert.deepEqual(received, [['raw message', 'peer']]);
      transport.close();
      assert.equal(transport.isOpen, false);
      assert.equal(left, 1);
      receive('late message', { peerId: 'peer' });
      assert.equal(received.length, 1);
    },
  ],
  [
    'network adapter: two simulated peers, role checks, input, reconnect',
    async () => {
      const endpoints = new Map();
      const load = (id) => async () => () => {
        const ep = { id, msg: () => {}, joined: () => {}, left: () => {} };
        endpoints.set(id, ep);
        return {
          makeAction: () => ({
            send: async (data, { target }) => {
              const remote = endpoints.get(target);
              if (remote) remote.msg(data, { peerId: id });
            },
            onMessage: (cb) => {
              ep.msg = cb;
            },
          }),
          onPeerJoin: (cb) => {
            ep.joined = cb;
          },
          onPeerLeave: (cb) => {
            ep.left = cb;
          },
          onError: () => {},
          leave: async () => {},
        };
      };
      const inbox = [[], []],
        ready = [0, 0],
        lost = [0, 0];
      const cb = (i) => ({
        ready: () => ready[i]++,
        lost: () => lost[i]++,
        message: (m) => inbox[i].push(m),
        error: (message) => {
          throw Error(message);
        },
      });
      const h = new Network('host', 'a'.repeat(24), cb(0), load('h')),
        g = new Network('guest', 'a'.repeat(24), cb(1), load('g'));
      await h.connect();
      await g.connect();
      endpoints.get('h').joined({ peerId: 'g' });
      endpoints.get('g').joined({ peerId: 'h' });
      assert.deepEqual(ready, [1, 1]);
      g.send({ v: 5, type: 'input', seq: 1, input: { ...idle(), x: 1 } });
      await Promise.resolve();
      assert.equal(inbox[0][0].type, 'input');
      h.send({ v: 5, type: 'state', world: createWorld(2, 'rookie', 12), paused: false });
      h.send({ v: 5, type: 'state', world: createWorld(2, 'rookie', 13), paused: false });
      assert.equal(h.metrics().busyDrops, 1);
      await Promise.resolve();
      assert.equal(inbox[1][0].type, 'state');
      assert.equal(h.metrics().stateSent, 1);
      assert.equal(g.metrics().stateReceived, 1);
      assert.equal(h.metrics().stateCharsSent, g.metrics().stateCharsReceived);
      assert.equal(g.metrics().inputSent, 1);
      assert.equal(h.metrics().inputReceived, 1);
      endpoints.get('h').left({ peerId: 'g' });
      endpoints.get('g').left({ peerId: 'h' });
      assert.deepEqual(lost, [1, 1]);
      endpoints.get('h').joined({ peerId: 'g' });
      assert.deepEqual(ready, [2, 2]);
      h.close();
      g.close();
    },
  ],
  [
    'warehouse scan and cooling are required before delivery',
    () => {
      const w = make();
      const c = { ...parcel('magnet'), x: TERMINALS[0].x, z: TERMINALS[0].z };
      w.parcels = [c];
      step(w, [idle()]);
      assert.equal(w.delivered, 0);
      c.x = STATIONS[0].x;
      c.z = STATIONS[0].z;
      for (let i = 0; i < 55; i++) step(w, [idle()]);
      assert.equal(c.work, 1);
      c.x = TERMINALS[0].x;
      c.z = TERMINALS[0].z;
      c.vx = c.vz = 0;
      step(w, [idle()]);
      assert.equal(w.delivered, 1);
      assert.equal(w.score, 140);
      const hot = { ...parcel('volatile'), x: STATIONS[1].x, z: STATIONS[1].z, heat: 8 };
      w.parcels = [hot];
      for (let i = 0; i < 55; i++) step(w, [idle()]);
      assert.equal(hot.work, 1);
      assert.ok(hot.heat < 2);
    },
  ],
  [
    'throw and relay award a one-time teamwork bonus',
    () => {
      const w = createWorld(2, 'rookie', 42);
      const [a, b] = w.players;
      const c = { ...parcel('standard'), x: 1.2, carrier: 0 };
      Object.assign(a, { x: 0, z: 0, held: c.id, facingX: 1, facingZ: 0 });
      Object.assign(b, { x: 4, z: 0, facingX: -1, facingZ: 0 });
      w.parcels = [c];
      step(w, [{ ...idle(), stabilize: 1 }, idle()]);
      assert.equal(a.held, -1);
      assert.ok(c.vx > 5);
      assert.ok(Math.abs(c.spin) > 0.1);
      assert.notEqual(c.angle, 0);
      for (let i = 0; i < 10; i++) step(w, [{ ...idle(), stabilize: 1 }, idle()]);
      step(w, [
        { ...idle(), stabilize: 1 },
        { ...idle(), grab: 1 },
      ]);
      assert.equal(b.held, c.id);
      assert.ok(c.assists & 1);
      b.held = -1;
      c.x = TERMINALS[0].x;
      c.z = TERMINALS[0].z;
      c.vx = c.vz = 0;
      step(w, [idle(), { ...idle(), grab: 1 }]);
      assert.equal(w.score, 160);
    },
  ],
  [
    'cooling a partner cargo records support bonus',
    () => {
      const w = createWorld(2, 'rookie', 42);
      const c = { ...parcel('volatile'), x: 1, heat: 5 };
      w.parcels = [c];
      Object.assign(w.players[0], { x: 0, z: 0 });
      Object.assign(w.players[1], { x: 2, z: 0, held: c.id });
      step(w, [{ ...idle(), stabilize: 1 }, idle()]);
      assert.ok(c.assists & 4);
      assert.ok(c.heat < 1);
    },
  ],
  [
    'closed gate blocks a robot; switch opens the shortcut for solo',
    () => {
      const w = make();
      w.parcels = [];
      w.spawn = 100;
      const p = w.players[0];
      Object.assign(p, { x: 0, z: GATE.z + 1 });
      for (let i = 0; i < 60; i++) step(w, [{ ...idle(), z: -1 }]);
      assert.ok(p.z > GATE.z + GATE.halfZ + 0.4);
      Object.assign(p, { x: SWITCH.x, z: SWITCH.z, vx: 0, vz: 0 });
      step(w, [idle()]);
      assert.equal(w.gateTime, 6);
      Object.assign(p, { x: 0, z: GATE.z + 1, vx: 0, vz: 0 });
      for (let i = 0; i < 40; i++) step(w, [{ ...idle(), z: -1 }]);
      assert.ok(p.z < GATE.z - 1);
    },
  ],
  [
    'gate remains open around occupied cargo and rewards a partner-assisted crossing',
    () => {
      const w = createWorld(2, 'rookie', 42);
      const [a, b] = w.players;
      const c = { ...parcel('standard'), x: 0, z: GATE.z + 0.035, vz: -5, carrier: 1 };
      w.parcels = [c];
      Object.assign(a, { x: SWITCH.x, z: SWITCH.z });
      Object.assign(b, { x: 0, z: GATE.z + 1.3, held: c.id, facingX: 0, facingZ: -1 });
      step(w, [idle(), { ...idle(), z: -1 }]);
      assert.ok(w.gateTime > 0);
      assert.ok(c.assists & 8);
      assert.ok(c.z < GATE.z);
      Object.assign(a, { x: -7, z: 2 });
      b.held = -1;
      b.x = 3;
      b.z = 2;
      Object.assign(c, { x: 0, z: GATE.z, vx: 0, vz: 0, spin: 0 });
      w.gateTime = 0.01;
      step(w, [idle(), idle()]);
      assert.ok(w.gateTime > 0);
      Object.assign(c, { x: TERMINALS[0].x, z: TERMINALS[0].z, vx: 0, vz: 0 });
      step(w, [idle(), idle()]);
      assert.equal(w.score, 220);
      for (let i = 0; i < 30; i++) step(w, [idle(), idle()]);
      assert.equal(w.gateTime, 0);
    },
  ],
  [
    'rotation interpolation uses the short path across angle wrap',
    () => {
      const a = make(),
        b = structuredClone(a);
      a.parcels[0].angle = Math.PI - 0.1;
      b.parcels[0].angle = -Math.PI + 0.1;
      assert.ok(Math.abs(interpolate(a, b, 0.5).parcels[0].angle) > 3);
    },
  ],
  [
    'presentation effects emit once per removal and clear on leaving',
    () => {
      const w = make(),
        fx = new MatchEffects(),
        initial = structuredClone(w);
      assert.deepEqual(fx.update(w, 0), []);
      assert.deepEqual(w, initial);
      w.parcels.pop();
      w.tick++;
      w.delivered++;
      w.seed = (w.seed + 1) >>> 0;
      assert.equal(fx.update(w, 0.1).length, 9);
      assert.equal(fx.update(w, 0.2).length, 9);
      assert.deepEqual(fx.update(w, 0.9), []);
      assert.deepEqual(fx.update(null, 1), []);
    },
  ],
  [
    'beveled geometry has finite vertices and respects box extents',
    () => {
      const box = [1, 2, 3, 2, 2, 2, [0.7, 0.5, 0.2], 0, 0.2];
      const faces = meshBox(box);
      assert.ok(faces.length > 6);
      for (const f of faces)
        for (const p of f.points) {
          assert.ok(p.every(Number.isFinite));
          assert.ok(
            Math.abs(p[0] - 1) <= 1.000001 &&
              Math.abs(p[1] - 2) <= 1.000001 &&
              Math.abs(p[2] - 3) <= 1.000001,
          );
        }
      assert.equal(meshBox(box.slice(0, 7)).length, 6);
      const shadow = shadowMesh({ x: 0, z: 0, radiusX: 1, radiusZ: 1, opacity: 0.3 }).flat();
      assert.ok(shadow.some((v) => v.alpha === 0) && shadow.some((v) => v.alpha === 0.3));
    },
  ],
  [
    'rookie guide reacts to held parcel and completed first order',
    () => {
      const w = make();
      assert.match(projectHud(w, 'solo', false).guide, /Подойдите/);
      const c = { ...parcel('magnet'), x: 0, z: 0 };
      w.parcels = [c];
      w.players[0].held = c.id;
      assert.match(projectHud(w, 'solo', false).guide, /сканере/);
      c.work = 1;
      assert.match(projectHud(w, 'solo', false).guide, /терминал A/);
      w.delivered = 1;
      assert.equal(projectHud(w, 'solo', false).guide, '');
    },
  ],
  [
    'reactor requires scanning before cooling and works in solo',
    () => {
      const w = make(),
        c = { ...parcel('reactor'), x: STATIONS[1].x, z: STATIONS[1].z };
      w.parcels = [c];
      for (let i = 0; i < 120; i++) updateProcessing(w, DT);
      assert.equal(c.work, 0);
      Object.assign(c, { x: STATIONS[0].x, z: STATIONS[0].z });
      for (let i = 0; i < 120; i++) updateProcessing(w, DT);
      assert.equal(c.work, 0.5);
      assert.equal(nextStation(c), 'volatile');
      Object.assign(c, { x: STATIONS[1].x, z: STATIONS[1].z });
      for (let i = 0; i < 120; i++) updateProcessing(w, DT);
      assert.equal(c.work, 1);
      Object.assign(c, { x: TERMINALS[0].x, z: TERMINALS[0].z });
      step(w, [idle()]);
      assert.equal(w.delivered, 1);
      assert.equal(w.complexDelivered, 1);
      assert.equal(w.score, 200);
    },
  ],
  [
    'partner power pad accelerates reactor processing and awards one assist',
    () => {
      const w = createWorld(2, 'rookie', 42);
      const c = { ...parcel('reactor'), x: STATIONS[0].x, z: STATIONS[0].z };
      w.parcels = [c];
      Object.assign(w.players[0], { x: STATIONS[0].x + 1, z: STATIONS[0].z });
      Object.assign(w.players[1], { x: POWER_PAD.x, z: POWER_PAD.z });
      for (let i = 0; i < 42; i++) updateProcessing(w, DT);
      assert.equal(c.work, 0.5);
      assert.equal(c.assists, 16);
      Object.assign(c, { x: STATIONS[1].x, z: STATIONS[1].z });
      Object.assign(w.players[0], { x: STATIONS[1].x, z: STATIONS[1].z + 1 });
      for (let i = 0; i < 42; i++) updateProcessing(w, DT);
      assert.equal(c.work, 1);
      assert.equal(c.assists, 16);
      Object.assign(c, { x: TERMINALS[0].x, z: TERMINALS[0].z });
      step(w, [idle(), idle()]);
      assert.equal(w.teamDelivered, 1);
      assert.equal(w.score, 320);
    },
  ],
  [
    'fragile impacts reduce bonus before packing but not after',
    () => {
      const w = make(),
        c = { ...parcel('fragile'), x: PACKER.x, z: PACKER.z };
      w.parcels = [c];
      damageFragile(w, c, 3);
      assert.equal(c.damage, 0);
      damageFragile(w, c, 8);
      assert.ok(c.damage > 0);
      const damage = c.damage;
      for (let i = 0; i < 70; i++) updateProcessing(w, DT);
      assert.equal(c.work, 1);
      damageFragile(w, c, 8);
      assert.equal(c.damage, damage);
      Object.assign(c, { x: TERMINALS[0].x, z: TERMINALS[0].z });
      step(w, [idle()]);
      assert.equal(w.score, 100 + Math.round(80 * (1 - damage)));
    },
  ],
  [
    'express deadlines and shared contracts reward exactly once',
    () => {
      const w = createWorld(2, 'rookie', 42);
      const deliver = (id, age) => {
        w.parcels = [
          {
            ...parcel('standard'),
            id,
            x: TERMINALS[0].x,
            z: TERMINALS[0].z,
            deadline: 38,
            age,
            assists: 1,
          },
        ];
        step(w, [idle(), idle()]);
      };
      deliver(70, 4);
      assert.equal(w.score, 250);
      deliver(71, 8);
      assert.equal(w.score, 825);
      assert.equal(w.expressDelivered, 2);
      assert.equal(w.teamDelivered, 2);
      const before = w.score;
      deliver(72, 39);
      assert.equal(w.score - before, 210);
      assert.equal(w.expressDelivered, 2);
      assert.equal(w.teamDelivered, 3);
      assert.equal(shiftStars(w), 0);
      w.status = 'won';
      assert.equal(shiftStars(w), 3);
      w.integrity = 60;
      assert.equal(shiftStars(w), 1);
    },
  ],
  ['seeded world is deterministic', () => assert.deepEqual(make(), make())],
  [
    'movement and dash consume energy',
    () => {
      const w = make();
      const x = w.players[0].x;
      step(w, [{ ...idle(), x: 1, dash: 1 }]);
      assert.ok(w.players[0].x > x);
      assert.ok(w.players[0].energy < 80);
    },
  ],
  [
    'grab edge is not repeated; release works',
    () => {
      const w = make();
      w.players[0].x = 0;
      w.players[0].z = 0;
      w.parcels = [{ ...parcel('standard'), x: 1 }];
      step(w, [{ ...idle(), grab: 1 }]);
      assert.equal(w.players[0].held, 55);
      step(w, [{ ...idle(), grab: 1 }]);
      assert.equal(w.players[0].held, 55);
      step(w, [{ ...idle(), grab: 2 }]);
      assert.equal(w.players[0].held, -1);
    },
  ],
  [
    'correct delivery awards score and wins at quota',
    () => {
      const w = make();
      w.delivered = w.quota - 1;
      w.parcels = [{ ...parcel('heavy'), x: TERMINALS[0].x, z: TERMINALS[0].z }];
      step(w, [idle()]);
      assert.equal(w.status, 'won');
      assert.equal(w.score, 150);
      assert.equal(w.parcels.length, 0);
    },
  ],
  [
    'wrong delivery damages station',
    () => {
      const w = make();
      w.parcels = [{ ...parcel('standard', 1), x: TERMINALS[0].x, z: TERMINALS[0].z }];
      step(w, [idle()]);
      assert.equal(w.integrity, 88);
      assert.equal(w.delivered, 0);
    },
  ],
  [
    'volatile explosion causes damage and releases held parcel',
    () => {
      const w = make();
      const p = w.players[0];
      p.x = 0;
      p.z = 0;
      p.held = 55;
      w.parcels = [{ ...parcel('volatile'), heat: 9.999 }];
      step(w, [idle()]);
      assert.equal(w.integrity, 82);
      assert.equal(p.held, -1);
    },
  ],
  [
    'stabilization cools a nearby parcel',
    () => {
      const w = make();
      w.players[0].x = 0;
      w.players[0].z = 0;
      w.parcels = [{ ...parcel('volatile'), heat: 8, x: 1 }];
      step(w, [{ ...idle(), stabilize: 1 }]);
      assert.ok(w.parcels[0].heat < 3);
      assert.ok(w.players[0].energy < 81);
    },
  ],
  [
    'magnetic force attracts a neighboring parcel',
    () => {
      const w = make();
      w.parcels = [parcel('magnet'), { ...parcel('standard'), id: 56, x: 2 }];
      step(w, [idle()]);
      assert.ok(w.parcels[1].vx < 0);
    },
  ],
  [
    'dual heavy grab is permitted',
    () => {
      const w = createWorld(2, 'rookie', 1);
      w.players[0].x = -1;
      w.players[0].z = 0;
      w.players[1].x = 1;
      w.players[1].z = 0;
      w.parcels = [parcel('heavy')];
      step(w, [
        { ...idle(), grab: 1 },
        { ...idle(), grab: 1 },
      ]);
      assert.equal(w.players[0].held, 55);
      assert.equal(w.players[1].held, 55);
      assert.ok(w.parcels[0].assists & 2);
    },
  ],
  [
    'regular parcel cannot have two holders',
    () => {
      const w = createWorld(2, 'rookie', 1);
      w.players[0].x = -1;
      w.players[0].z = 0;
      w.players[1].x = 1;
      w.players[1].z = 0;
      w.parcels = [parcel('standard')];
      step(w, [
        { ...idle(), grab: 1 },
        { ...idle(), grab: 1 },
      ]);
      assert.equal(w.players[0].held, 55);
      assert.equal(w.players[1].held, -1);
    },
  ],
  [
    'timeout stops game permanently',
    () => {
      const w = make();
      w.time = DT / 2;
      step(w, [idle()]);
      assert.equal(w.status, 'lost');
      const tick = w.tick;
      step(w, [idle()]);
      assert.equal(w.tick, tick);
    },
  ],
  [
    'parcel count is capped',
    () => {
      const w = make();
      for (let i = 0; i < 40; i++) {
        for (const c of w.parcels) c.z = 0;
        spawnParcel(w);
      }
      assert.equal(w.parcels.length, 18);
    },
  ],
  [
    'interpolation blends positions by ID',
    () => {
      const a = make(),
        b = structuredClone(a);
      b.players[0].x += 2;
      b.parcels[0].x += 2;
      const c = interpolate(a, b, 0.5);
      assert.equal(c.players[0].x, a.players[0].x + 1);
      assert.equal(c.parcels[0].x, a.parcels[0].x + 1);
    },
  ],
  [
    'protocol rejects malformed and hostile inputs',
    () => {
      assert.equal(decode('{'), null);
      assert.equal(decode('x'.repeat(35001)), null);
      assert.equal(
        decode(JSON.stringify({ v: 5, type: 'input', seq: 1, input: { ...idle(), x: 99 } })),
        null,
      );
      assert.equal(decode(JSON.stringify({ v: 99, type: 'lobby' })), null);
      assert.equal(decode(JSON.stringify({ v: 1, type: 'lobby' })), null);
      assert.equal(
        decode(JSON.stringify({ v: 5, type: 'input', seq: 1, input: idle() })).type,
        'input',
      );
    },
  ],
  [
    'snapshot validation accepts actual state, rejects invalid IDs',
    () => {
      const w = createWorld(2, 'normal', 42);
      assert.ok(validWorld(w));
      assert.equal(
        decode(JSON.stringify({ v: 5, type: 'state', world: w, paused: false })).type,
        'state',
      );
      assert.equal(decode(JSON.stringify({ v: 2, type: 'lobby' })), null);
      assert.equal(decode(JSON.stringify({ v: 3, type: 'lobby' })), null);
      w.expressDelivered = 1;
      assert.equal(validWorld(w), false);
      w.expressDelivered = 0;
      w.parcels[0].deadline = 61;
      assert.equal(validWorld(w), false);
      w.parcels[0].deadline = 0;
      w.parcels[0].damage = 2;
      assert.equal(validWorld(w), false);
      w.parcels[0].damage = 0;
      w.parcels[0].spin = 11;
      assert.equal(validWorld(w), false);
      w.parcels[0].spin = 0;
      w.gateTime = 7;
      assert.equal(validWorld(w), false);
      w.gateTime = 0;
      w.parcels[0].work = 2;
      assert.equal(validWorld(w), false);
      w.parcels[0].work = 1;
      w.parcels[0].target = 99;
      assert.equal(validWorld(w), false);
    },
  ],
  [
    '120s of simulation is bounded and serializable',
    () => {
      const w = createWorld(2, 'chaos', 123);
      for (let n = 0; n < 7201; n++) {
        step(w, [
          {
            ...idle(),
            x: Math.sin(n / 100),
            z: Math.cos(n / 200),
            grab: Math.floor(n / 120),
            dash: Math.floor(n / 150),
            stabilize: Math.floor(n / 200),
          },
          idle(),
        ]);
        assert.ok(validWorld(w));
      }
      assert.equal(w.status, 'lost');
    },
  ],
];
