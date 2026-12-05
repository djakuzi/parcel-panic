import type { PhysicsBody } from './body.js';

export const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export function bound(b: PhysicsBody, r: number, bounds: { x: number; z: number }) {
  for (const key of ['x', 'z'] as const) {
    const v = key === 'x' ? 'vx' : 'vz';
    const limit = bounds[key] - r;
    if (Math.abs(b[key]) > limit) {
      b[key] = Math.sign(b[key]) * limit;
      b[v] *= -0.35;
    }
  }
}
export function collide(
  a: PhysicsBody,
  b: PhysicsBody,
  ra: number,
  rb: number,
  ma: number,
  mb: number,
) {
  let dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  const min = ra + rb;
  if (d >= min) return;
  if (d < 0.0001) {
    dx = 0.0001;
    dz = 0;
    d = 0.0001;
  }
  const nx = dx / d,
    nz = dz / d,
    ia = 1 / ma,
    ib = 1 / mb,
    sum = ia + ib;
  const overlap = min - d;
  a.x -= (nx * overlap * ia) / sum;
  a.z -= (nz * overlap * ia) / sum;
  b.x += (nx * overlap * ib) / sum;
  b.z += (nz * overlap * ib) / sum;
  const closing = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (closing < 0) {
    const j = (-1.25 * closing) / sum;
    a.vx -= j * nx * ia;
    a.vz -= j * nz * ia;
    b.vx += j * nx * ib;
    b.vz += j * nz * ib;
  }
}

export type HalfBox = { x: number; z: number };

// Normal points from a to b. Zero inverse mass represents immovable geometry.
function contact(a: PhysicsBody, b: PhysicsBody, nx: number, nz: number, overlap: number, ia: number, ib: number) {
  const sum = ia + ib;
  if (overlap <= 0 || sum <= 0) return;
  const correction = overlap / sum;
  a.x -= nx * correction * ia;
  a.z -= nz * correction * ia;
  b.x += nx * correction * ib;
  b.z += nz * correction * ib;
  const closing = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (closing >= 0) return;
  const impulse = -1.08 * closing / sum;
  a.vx -= impulse * nx * ia;
  a.vz -= impulse * nz * ia;
  b.vx += impulse * nx * ib;
  b.vz += impulse * nz * ib;
}

export function collideBoxes(a: PhysicsBody, b: PhysicsBody, ha: HalfBox, hb: HalfBox, ia: number, ib: number) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const px = ha.x + hb.x - Math.abs(dx), pz = ha.z + hb.z - Math.abs(dz);
  if (px <= 0 || pz <= 0) return;
  if (px < pz) contact(a, b, dx < 0 ? -1 : 1, 0, px, ia, ib);
  else contact(a, b, 0, dz < 0 ? -1 : 1, pz, ia, ib);
}

export function collideCircleBox(circle: PhysicsBody, box: PhysicsBody, radius: number, half: HalfBox, ic: number, ib: number) {
  const dx = circle.x - box.x, dz = circle.z - box.z;
  const x = Math.max(-half.x, Math.min(half.x, dx));
  const z = Math.max(-half.z, Math.min(half.z, dz));
  const nx = x - dx, nz = z - dz;
  const d = Math.hypot(nx, nz);
  if (d >= radius) return;
  if (d > 1e-8) {
    contact(circle, box, nx / d, nz / d, radius - d, ic, ib);
  } else {
    const px = half.x - Math.abs(dx), pz = half.z - Math.abs(dz);
    if (px < pz) contact(circle, box, dx < 0 ? 1 : -1, 0, radius + px, ic, ib);
    else contact(circle, box, 0, dz < 0 ? 1 : -1, radius + pz, ic, ib);
  }
}
