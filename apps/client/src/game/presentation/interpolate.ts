import { blendBody } from '../../engine/interpolation/blendBody.js';
import type { World } from '../world/types.js';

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
