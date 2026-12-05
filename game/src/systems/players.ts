import { integrate, bound } from '@parcel-panic/engine';
import { EMPTY_INPUT, type Input } from '../entities/player.js';
import { applyGrab } from '../mechanics/grab.js';
import { applyThrow } from '../mechanics/throw.js';
import { applyDash } from '../mechanics/dash.js';
import { applyStabilize } from '../mechanics/stabilize.js';
import { BOUNDS } from '../scenes/sector07.js';
import { clamp } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function updatePlayers(w: World, inputs: readonly Input[], dt: number) {
  for (let i = 0; i < w.players.length; i++) {
    const p = w.players[i],
      input = inputs[i] ?? EMPTY_INPUT;
    const len = Math.max(1, Math.hypot(input.x, input.z));
    const x = input.x / len,
      z = input.z / len;
    if (Math.hypot(x, z) > 0.1) {
      p.facingX = x;
      p.facingZ = z;
    }
    applyGrab(w, p, input);
    const held = w.parcels.find((c) => c.id === p.held);
    if (!held) p.held = -1;
    p.cooldown = Math.max(0, p.cooldown - dt);
    const together = held?.kind === 'heavy' && w.players.filter((other) => other.held === held.id).length === 2;
    const speed = together ? 5.1 : held?.kind === 'heavy' ? 3.3 : held ? 5.1 : 6.8;
    const friction = 1 - Math.exp(-16 * dt);
    p.vx += (x * speed - p.vx) * friction;
    p.vz += (z * speed - p.vz) * friction;
    if (!applyThrow(w, p, input)) applyDash(p, input);
    applyStabilize(w, p, input);
    p.energy = clamp(p.energy + dt * (w.event === 'blackout' ? 3 : 13), 0, 100);
    integrate(p, dt);
    bound(p, 0.45, BOUNDS);
  }
}
