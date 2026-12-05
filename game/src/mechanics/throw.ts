import type { Input, Player } from '../entities/player.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

// Space throws a held light parcel; it remains a dash when empty-handed.
export function applyThrow(w: World, p: Player, input: Input): boolean {
  const c = w.parcels.find((parcel) => parcel.id === p.held);
  if (!c) return false;
  if (input.dash === p.dash) return true;
  p.dash = input.dash;
  if (c.kind === 'heavy') {
    notice(w, 'Тяжёлый груз: несите вместе, E — отпустить');
    return true;
  }
  if (p.energy < 12 || p.cooldown > 0) return true;
  p.energy -= 12;
  p.cooldown = 0.35;
  p.held = -1;
  c.x = p.x + p.facingX * 1.15;
  c.z = p.z + p.facingZ * 1.15;
  c.vx = p.facingX * 10.8 + p.vx * 0.2;
  c.vz = p.facingZ * 10.8 + p.vz * 0.2;
  c.flight = 1.15;
  c.lastThrower = w.players.indexOf(p);
  notice(w, 'Пас! E — поймать груз');
  return true;
}
