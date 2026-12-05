import { dist } from '@parcel-panic/engine';
import type { Player, Input } from '../entities/player.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function applyGrab(w: World, p: Player, input: Input) {
  if (input.grab !== p.grab) {
    p.grab = input.grab;
    if (p.held >= 0) p.held = -1;
    else {
      let best = 2.1;
      for (const c of w.parcels) {
        const d = dist(p, c);
        if (d < best && (c.kind === 'heavy' || !w.players.some((other) => other.held === c.id))) {
          best = d;
          p.held = c.id;
        }
      }
      const caught = w.parcels.find((c) => c.id === p.held);
      if (caught && caught.flight > 0) {
        if (caught.lastThrower >= 0 && caught.lastThrower !== w.players.indexOf(p) && !caught.relayed) {
          caught.relayed = true;
          notice(w, 'Отличный пас! +75 за доставку');
        }
        caught.flight = 0;
        caught.vx *= 0.15;
        caught.vz *= 0.15;
      }
    }
  }
}
