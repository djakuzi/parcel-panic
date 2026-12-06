import { dist } from '@parcel-panic/engine';
import type { Player, Input } from '../entities/player.js';
import { notice } from '../world/helpers.js';
import { canRechargePartner, operatorRole } from './operators.js';
import type { World } from '../world/types.js';

export function applyStabilize(w: World, p: Player, input: Input) {
  if (input.stabilize === p.stabilize) return;
  p.stabilize = input.stabilize;
  if (p.energy < 20) return;
  const recharge = canRechargePartner(w, p);
  const engineer = operatorRole(w, w.players.indexOf(p)) === 'engineer';
  p.energy -= 20;
  if (recharge) w.players[0].energy = Math.min(100, w.players[0].energy + 16);
  const held = w.parcels.find((c) => c.id === p.held);
  if (
    held &&
    held.kind !== 'heavy' &&
    held.kind !== 'volatile' &&
    held.kind !== 'reactor' &&
    held.kind !== 'fragile'
  ) {
    p.held = -1;
    held.vx = p.facingX * 11 + p.vx * 0.2;
    held.vz = p.facingZ * 11 + p.vz * 0.2;
    held.spin = 2.4 * (p.facingX >= 0 ? 1 : -1);
    notice(w, 'Бросок! Ловите груз клавишей E');
    return;
  }
  for (const c of w.parcels) {
    if (dist(p, c) >= (engineer ? 4 : 3.2)) continue;
    if (
      c.kind === 'volatile' &&
      c.heat >= 2 &&
      w.players.some((other) => other !== p && other.held === c.id)
    ) {
      if (!(c.assists & 4)) notice(w, 'Поддержка напарника! +80 при доставке');
      c.assists |= 4;
    }
    c.heat = Math.max(0, c.heat - (engineer ? 8 : 6));
    c.vx *= 0.2;
    c.vz *= 0.2;
    c.spin *= 0.2;
  }
  if (recharge) notice(w, 'Инженер передал напарнику 16 энергии');
  else if (
    !w.parcels.some(
      (c) => c.kind === 'volatile' && c.assists & 4 && dist(p, c) < (engineer ? 4 : 3.2),
    )
  )
    notice(w, 'Стабилизирующий импульс');
}
