import { blendBody, wrapAngle } from '@parcel-panic/engine';
import type { World } from '@parcel-panic/game';

/** Snapshots are immutable after decode. Index only the previous received snapshot. */
export class SnapshotInterpolator {
  private previous: World | null = null;
  private parcels = new Map<number, World['parcels'][number]>();

  reset() {
    this.previous = null;
    this.parcels.clear();
  }

  sample(a: World, b: World, t: number): World {
    if (a === b || a.arenaId !== b.arenaId || t >= 1) {
      this.reset();
      return b;
    }
    if (this.previous !== a) {
      this.previous = a;
      this.parcels.clear();
      for (const p of a.parcels) {
        if (!this.parcels.has(p.id)) this.parcels.set(p.id, p);
      }
    }
    return {
      ...b,
      time: a.time + (b.time - a.time) * t,
      players: b.players.map((p, i) => {
        const old = a.players[i];
        return old && old.x === p.x && old.z === p.z ? p : blendBody(old, p, t);
      }),
      parcels: b.parcels.map((p) => {
        const old = this.parcels.get(p.id);
        if (!old || (old.x === p.x && old.z === p.z && old.angle === p.angle)) return p;
        return {
          ...blendBody(old, p, t),
          angle: wrapAngle(old.angle + wrapAngle(p.angle - old.angle) * t),
        };
      }),
    };
  }
}

export function interpolate(a: World, b: World, t: number): World {
  return new SnapshotInterpolator().sample(a, b, t);
}
