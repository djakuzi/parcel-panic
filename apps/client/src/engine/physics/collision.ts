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
    dx = 1;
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
