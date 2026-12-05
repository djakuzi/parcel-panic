import { blendBody } from '@parcel-panic/engine';
import type { World } from '@parcel-panic/game';

export function interpolate(a: World, b: World, t: number): World {
  return {
    ...b,
    players: b.players.map((p, i) => blendBody(a.players[i], p, t)),
    parcels: b.parcels.map((p) =>
      blendBody(
        a.parcels.find((o) => o.id === p.id),
        p,
        t,
      ),
    ),
  };
}
