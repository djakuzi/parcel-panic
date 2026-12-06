import type { World } from '../world/types.js';
import { getArena } from './arenas.js';

type Point = { x: number; z: number };

export function clearCarryPath(w: World, a: Point, b: Point): boolean {
  const arena = getArena(w.arenaId);
  const walls = w.gateTime > 0 ? arena.barriers : [...arena.barriers, arena.gate];
  for (const wall of walls) {
    let enter = 0;
    let exit = 1;
    for (const axis of ['x', 'z'] as const) {
      const delta = b[axis] - a[axis];
      const half = axis === 'x' ? wall.halfX : wall.halfZ;
      const lo = wall[axis] - half;
      const hi = wall[axis] + half;
      if (Math.abs(delta) < 1e-8) {
        if (a[axis] < lo || a[axis] > hi) {
          enter = 1;
          exit = 0;
          break;
        }
      } else {
        const first = (lo - a[axis]) / delta;
        const second = (hi - a[axis]) / delta;
        enter = Math.max(enter, Math.min(first, second));
        exit = Math.min(exit, Math.max(first, second));
      }
    }
    if (enter <= exit) return false;
  }
  return true;
}
