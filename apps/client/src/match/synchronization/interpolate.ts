import { blendBody, wrapAngle } from '@parcel-panic/engine';
import type { World } from '@parcel-panic/game';

export function interpolate(a: World, b: World, t: number): World {
  if (a.arenaId !== b.arenaId) return b;
  return {
    ...b,
    time: a.time + (b.time - a.time) * t,
    players: b.players.map((p, i) => blendBody(a.players[i], p, t)),
    parcels: b.parcels.map((p) => {
      const previous = a.parcels.find((o) => o.id === p.id);
      const next = blendBody(previous, p, t);
      return previous
        ? { ...next, angle: wrapAngle(previous.angle + wrapAngle(p.angle - previous.angle) * t) }
        : next;
    }),
  };
}
