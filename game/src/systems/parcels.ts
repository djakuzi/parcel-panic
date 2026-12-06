import { integrate, dist, wrapAngle } from '@parcel-panic/engine';
import { mass, radius } from '../entities/parcel.js';
import { getArena } from '../scenes/arenas.js';
import { flowMultiplier, inHandoff } from '../scenes/interactions.js';
import { clearCarryPath } from '../scenes/visibility.js';
import { switchOccupied } from './equipment.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function updateParcels(w: World, dt: number) {
  const { gate: GATE, flowZones } = getArena(w.arenaId);
  const flow = flowMultiplier(w);
  // Evaluate magnetic forces against the same positions before integrating any parcel.
  for (const c of w.parcels) {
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
  }
  for (const c of w.parcels) {
    c.age += dt;
    for (const p of w.players) {
      if (p.held !== c.id) continue;
      if (dist(p, c) > 4 || !clearCarryPath(w, p, c)) p.held = -1;
    }
    const holders = w.players.filter((p) => p.held === c.id);
    if (holders.length === 2 && !(c.assists & 2)) {
      c.assists |= 2;
    }
    if (holders.length) {
      let x = 0,
        z = 0,
        vx = 0,
        vz = 0;
      const reach = radius(c) + 0.65;
      for (const p of holders) {
        x += p.x + p.facingX * reach;
        z += p.z + p.facingZ * reach;
        vx += p.vx;
        vz += p.vz;
      }
      const n = holders.length,
        gain = n === 2 ? 42 : 32 / Math.sqrt(mass(c));
      const damping = 2 * Math.sqrt(gain);
      c.vx += ((x / n - c.x) * gain + (vx / n - c.vx) * damping) * dt;
      c.vz += ((z / n - c.z) * gain + (vz / n - c.vz) * damping) * dt;
    } else if (c.z > 5.0 && c.z < 6.8) {
      c.vz -= 3.2 * dt;
    }
    if (!holders.length)
      for (const zone of flowZones) {
        if (Math.abs(c.x - zone.x) < zone.halfX && Math.abs(c.z - zone.z) < zone.halfZ) {
          c.vx += zone.ax * flow * dt;
          c.vz += zone.az * flow * dt;
        }
      }
    if (c.kind === 'volatile') c.heat = Math.max(0, c.heat + dt * (holders.length ? 1.25 : -0.25));
    if (w.event === 'wind') {
      c.vx += (dt * 2.7) / mass(c);
      c.vz += dt * 0.6;
    }
    const drag = Math.exp(-dt * (holders.length ? 0.8 : c.kind === 'slippery' ? 0.65 : 2.4));
    c.vx *= drag;
    c.vz *= drag;
    if (!holders.length && inHandoff(w, c)) {
      const brake = Math.exp(-8 * dt);
      c.vx *= brake;
      c.vz *= brake;
      c.spin *= brake;
    }
    const speed = Math.hypot(c.vx, c.vz);
    if (speed > 13) {
      c.vx *= 13 / speed;
      c.vz *= 13 / speed;
    }
    const previousZ = c.z;
    c.spin *= Math.exp(-dt * (holders.length ? 5 : 1.8));
    c.angle = wrapAngle(c.angle + c.spin * dt);
    integrate(c, dt);
    if (
      w.gateTime > 0 &&
      previousZ >= GATE.z &&
      c.z < GATE.z &&
      Math.abs(c.x - GATE.x) < GATE.halfX - radius(c) &&
      holders.length === 1 &&
      w.players.length === 2 &&
      switchOccupied(w, w.players.indexOf(holders[0])) &&
      !(c.assists & 8)
    ) {
      c.assists |= 8;
      notice(w, 'Проход открыт напарником! +120 при доставке');
    }
  }
}
