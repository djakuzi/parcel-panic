import type { PhysicsBody } from './body.js';

export type Shape = { radius: number } | { halfX: number; halfZ: number };
export type Contact = { nx: number; nz: number; penetration: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function circleBox(
  a: PhysicsBody,
  r: number,
  b: PhysicsBody,
  box: { halfX: number; halfZ: number },
): Contact | null {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  const x = clamp(dx, -box.halfX, box.halfX),
    z = clamp(dz, -box.halfZ, box.halfZ);
  const nx = x - dx,
    nz = z - dz,
    d = Math.hypot(nx, nz);
  if (d > 0.000001) return d < r ? { nx: nx / d, nz: nz / d, penetration: r - d } : null;
  const px = box.halfX - Math.abs(dx),
    pz = box.halfZ - Math.abs(dz);
  return px <= pz
    ? { nx: dx >= 0 ? -1 : 1, nz: 0, penetration: px + r }
    : { nx: 0, nz: dz >= 0 ? -1 : 1, penetration: pz + r };
}

export function contact(a: PhysicsBody, sa: Shape, b: PhysicsBody, sb: Shape): Contact | null {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  if ('radius' in sa) {
    if (!('radius' in sb)) return circleBox(a, sa.radius, b, sb);
    const d = Math.hypot(dx, dz),
      penetration = sa.radius + sb.radius - d;
    if (penetration <= 0) return null;
    return d < 0.000001 ? { nx: 1, nz: 0, penetration } : { nx: dx / d, nz: dz / d, penetration };
  }
  if ('radius' in sb) {
    const c = circleBox(b, sb.radius, a, sa);
    return c ? { nx: -c.nx, nz: -c.nz, penetration: c.penetration } : null;
  }
  const px = sa.halfX + sb.halfX - Math.abs(dx),
    pz = sa.halfZ + sb.halfZ - Math.abs(dz);
  if (px <= 0 || pz <= 0) return null;
  return px <= pz
    ? { nx: dx >= 0 ? 1 : -1, nz: 0, penetration: px }
    : { nx: 0, nz: dz >= 0 ? 1 : -1, penetration: pz };
}

/** Inverse mass zero makes a body static. Return the normal impulse for feedback. */
export function solveContact(
  a: PhysicsBody,
  sa: Shape,
  ia: number,
  b: PhysicsBody,
  sb: Shape,
  ib: number,
  bounce = 0.08,
  friction = 0.35,
): number {
  const c = contact(a, sa, b, sb),
    sum = ia + ib;
  if (!c || sum <= 0) return 0;
  const { nx, nz, penetration } = c;
  const correction = (Math.max(0, penetration - 0.001) * 0.85) / sum;
  a.x -= nx * correction * ia;
  a.z -= nz * correction * ia;
  b.x += nx * correction * ib;
  b.z += nz * correction * ib;
  const vx = b.vx - a.vx,
    vz = b.vz - a.vz,
    closing = vx * nx + vz * nz;
  if (closing >= 0) return 0;
  const impulse = (-(1 + (closing < -1 ? bounce : 0)) * closing) / sum;
  const tangent = clamp(-(-vx * nz + vz * nx) / sum, -impulse * friction, impulse * friction);
  const jx = nx * impulse - nz * tangent,
    jz = nz * impulse + nx * tangent;
  a.vx -= jx * ia;
  a.vz -= jz * ia;
  b.vx += jx * ib;
  b.vz += jz * ib;
  return impulse;
}
