import type { Player, Input } from '../entities/player.js';

export function applyDash(p: Player, input: Input) {
  if (input.dash !== p.dash) {
    p.dash = input.dash;
    if (p.energy >= 24 && p.cooldown === 0) {
      p.energy -= 24;
      p.cooldown = 0.75;
      p.vx += p.facingX * 12;
      p.vz += p.facingZ * 12;
    }
  }
}
