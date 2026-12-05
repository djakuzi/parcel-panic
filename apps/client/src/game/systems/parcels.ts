import { integrate } from '../../engine/physics/body.js';
import { bound, dist } from '../../engine/physics/collision.js';
import { mass, radius } from '../entities/parcel.js';
import { BOUNDS } from '../scenes/sector07.js';
import type { World } from '../world/types.js';

export function updateParcels(w: World, dt: number) {
  for (const c of w.parcels) {
    c.age += dt;
    const holders = w.players.filter((p) => p.held === c.id);
    for (const p of holders) {
      const dx = p.x + p.facingX * 0.85 - c.x,
        dz = p.z + p.facingZ * 0.85 - c.z;
      const k = 19 / mass(c);
      c.vx += dx * k * dt;
      c.vz += dz * k * dt;
      if (dist(p, c) > 4) p.held = -1;
    }
    if (c.kind === 'volatile') c.heat = Math.max(0, c.heat + dt * (holders.length ? 1.25 : -0.25));
    if (w.event === 'wind') {
      c.vx += (dt * 2.7) / mass(c);
      c.vz += dt * 0.6;
    }
    if (c.kind === 'magnet' || w.event === 'surge')
      for (const other of w.parcels) {
        if (other === c) continue;
        const d = dist(c, other);
        if (d > 0.8 && d < 3.4) {
          const f = ((3.4 - d) * dt * (w.event === 'surge' ? 2.2 : 1.4)) / mass(other);
          other.vx += ((c.x - other.x) / d) * f;
          other.vz += ((c.z - other.z) / d) * f;
        }
      }
    const drag = Math.exp(-dt * (holders.length ? 4.5 : c.kind === 'slippery' ? 0.65 : 2.4));
    c.vx *= drag;
    c.vz *= drag;
    const speed = Math.hypot(c.vx, c.vz);
    if (speed > 13) {
      c.vx *= 13 / speed;
      c.vz *= 13 / speed;
    }
    integrate(c, dt);
    bound(c, radius(c), BOUNDS);
  }
}
