import { integrate, bound, dist } from '@parcel-panic/engine';
import { mass, radius } from '../entities/parcel.js';
import { BOUNDS } from '../scenes/sector07.js';
import type { World } from '../world/types.js';

export function updateParcels(w: World, dt: number) {
  for (const c of w.parcels) {
    c.age += dt;
    c.flight = Math.max(0, c.flight - dt);
    const holders = w.players.filter((p) => p.held === c.id);
    for (const p of holders) {
      const reach = c.kind === 'heavy' ? 1.15 : 0.95;
      const dx = p.x + p.facingX * reach - c.x,
        dz = p.z + p.facingZ * reach - c.z;
      const k = 36 / mass(c);
      c.vx += dx * k * dt;
      c.vz += dz * k * dt;
      if (dist(p, c) > 3.6) p.held = -1;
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
    if (!holders.length && c.flight <= 0 && c.z > 4.8 && c.z < 6.5) c.vx += (1.8 - c.vx) * Math.min(1, dt * 2);
    const drag = Math.exp(-dt * (holders.length ? 6 : c.flight > 0 ? 0.7 : c.kind === 'slippery' ? 0.65 : 2.4));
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
