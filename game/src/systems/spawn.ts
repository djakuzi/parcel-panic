import { KINDS, MAX_PARCELS, SPAWN_INTERVALS, type Kind } from '../config/game.js';
import { initialWork } from '../systems/orders.js';
import { priorityKind } from '../mechanics/operators.js';
import { notice, random } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function spawnParcel(w: World, kind?: Kind) {
  if (w.parcels.length >= MAX_PARCELS) return;
  const offset = Math.floor(random(w) * 8);
  const lane = Array.from({ length: 8 }, (_, i) => -8.75 + ((i + offset) % 8) * 2.5).find((x) =>
    w.parcels.every((c) => Math.hypot(c.x - x, c.z - 5.7) > 1.65),
  );
  if (lane === undefined) return;
  const x = lane,
    z = 5.7;
  const rolled =
    kind ??
    (w.nextId === 5
      ? 'reactor'
      : w.nextId === 6
        ? 'fragile'
        : KINDS[Math.floor(random(w) * KINDS.length)]);
  const priority = !kind && w.players.length === 2 && w.nextId >= 7 && w.nextId % 4 === 3;
  const cargoKind = priority ? priorityKind(w) : rolled;
  w.parcels.push({
    id: w.nextId++,
    kind: cargoKind,
    target: Math.floor(random(w) * 3),
    x,
    z,
    vx: 0,
    vz: 0,
    heat: 0,
    age: 0,
    angle: 0,
    spin: 0,
    work: priority ? 0 : initialWork(cargoKind),
    deadline: !kind && (w.nextId - 1) % 2 === 1 ? 38 : 0,
    damage: 0,
    carrier: -1,
    assists: 0,
  });
}

export function updateSpawning(w: World, dt: number) {
  w.spawn -= dt;
  if (w.spawn <= 0) {
    spawnParcel(w);
    w.spawn = SPAWN_INTERVALS[w.difficulty] / (w.players.length === 2 ? 1.35 : 1);
    if (w.parcels.length >= 14) {
      w.integrity -= 4;
      notice(w, 'Переполнение склада −4%');
    }
  }
}
