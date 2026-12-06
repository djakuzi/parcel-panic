import { dist } from '@parcel-panic/engine';
import type { Player, Input } from '../entities/player.js';
import type { Parcel } from '../entities/parcel.js';
import { clearCarryPath } from '../scenes/visibility.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function applyGrab(w: World, p: Player, input: Input) {
  if (input.grab === p.grab) return;
  p.grab = input.grab;
  if (p.held >= 0) {
    p.held = -1;
    return;
  }
  const index = w.players.indexOf(p);
  const c = findGrabTarget(w, p);
  if (!c) return;
  p.held = c.id;
  if (c.carrier >= 0 && c.carrier !== index && !(c.assists & 1)) {
    c.assists |= 1;
    notice(w, 'Эстафета! +60 при доставке');
  }
  c.carrier = index;
}

export function findGrabTarget(w: World, p: Player): Parcel | undefined {
  let best = 2.1;
  let target: Parcel | undefined;
  for (const c of w.parcels) {
    const d = dist(p, c);
    if (
      d < best &&
      clearCarryPath(w, p, c) &&
      (c.kind === 'heavy' || !w.players.some((other) => other.held === c.id))
    ) {
      best = d;
      target = c;
    }
  }
  return target;
}
