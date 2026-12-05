import type { PhysicsBody } from './body.js';
import type { Shape, Contact } from './contact.js';

export type RigidBody = PhysicsBody & { angle?: number; spin?: number };
type Vec = { x: number; z: number };
type RigidContact = Contact & { x: number; z: number };
const dot = (a: Vec, b: Vec) => a.x * b.x + a.z * b.z;
const cross = (a: Vec, b: Vec) => a.x * b.z - a.z * b.x;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const subtract = (a: Vec, b: Vec) => ({ x: a.x - b.x, z: a.z - b.z });

function axes(b: RigidBody): [Vec, Vec] {
  const c = Math.cos(b.angle ?? 0),
    s = Math.sin(b.angle ?? 0);
  return [
    { x: c, z: s },
    { x: -s, z: c },
  ];
}

export function extent(body: RigidBody, shape: Shape, axis: Vec): number {
  if ('radius' in shape) return shape.radius;
  const [u, v] = axes(body);
  return Math.abs(dot(u, axis)) * shape.halfX + Math.abs(dot(v, axis)) * shape.halfZ;
}

function cornerAxis(
  circle: RigidBody,
  box: RigidBody,
  shape: { halfX: number; halfZ: number },
): Vec | null {
  const [u, v] = axes(box),
    d = subtract(circle, box);
  const x = clamp(dot(d, u), -shape.halfX, shape.halfX),
    z = clamp(dot(d, v), -shape.halfZ, shape.halfZ);
  const delta = { x: d.x - u.x * x - v.x * z, z: d.z - u.z * x - v.z * z };
  const length = Math.hypot(delta.x, delta.z);
  return length > 1e-8 ? { x: delta.x / length, z: delta.z / length } : null;
}

/** SAT for circles and oriented rectangles. One approximate contact point per pair. */
export function rigidContact(
  a: RigidBody,
  sa: Shape,
  b: RigidBody,
  sb: Shape,
): RigidContact | null {
  const d = subtract(b, a);
  const candidates: Vec[] = [];
  if (!('radius' in sa)) candidates.push(...axes(a));
  if (!('radius' in sb)) candidates.push(...axes(b));
  if ('radius' in sa && !('radius' in sb)) {
    const axis = cornerAxis(a, b, sb);
    if (axis) candidates.push(axis);
  } else if (!('radius' in sa) && 'radius' in sb) {
    const axis = cornerAxis(b, a, sa);
    if (axis) candidates.push(axis);
  } else if ('radius' in sa && 'radius' in sb) {
    const len = Math.hypot(d.x, d.z);
    candidates.push(len > 1e-8 ? { x: d.x / len, z: d.z / len } : { x: 1, z: 0 });
  }
  let penetration = Infinity,
    normal = { x: 1, z: 0 };
  for (const axis of candidates) {
    const projection = dot(d, axis);
    const overlap = extent(a, sa, axis) + extent(b, sb, axis) - Math.abs(projection);
    if (overlap <= 0) return null;
    if (overlap < penetration) {
      penetration = overlap;
      normal = projection < 0 ? { x: -axis.x, z: -axis.z } : axis;
    }
  }
  const tangent = { x: -normal.z, z: normal.x };
  const aN = dot(a, normal) + extent(a, sa, normal),
    bN = dot(b, normal) - extent(b, sb, normal);
  const midN = (aN + bN) / 2;
  let midT: number;
  if ('radius' in sa) midT = dot(a, tangent);
  else if ('radius' in sb) midT = dot(b, tangent);
  else {
    // Midpoint of overlapping tangential projections; a stable single-point approximation.
    const aT = dot(a, tangent),
      bT = dot(b, tangent);
    const ar = extent(a, sa, tangent),
      br = extent(b, sb, tangent);
    midT = (Math.max(aT - ar, bT - br) + Math.min(aT + ar, bT + br)) / 2;
  }
  return {
    nx: normal.x,
    nz: normal.z,
    penetration,
    x: normal.x * midN + tangent.x * midT,
    z: normal.z * midN + tangent.z * midT,
  };
}

function inverseInertia(body: RigidBody, shape: Shape, invMass: number): number {
  if (body.spin === undefined || invMass === 0) return 0;
  return 'radius' in shape
    ? (2 * invMass) / (shape.radius * shape.radius)
    : (3 * invMass) / (shape.halfX * shape.halfX + shape.halfZ * shape.halfZ);
}

function pointVelocity(b: RigidBody, r: Vec): Vec {
  const w = b.spin ?? 0;
  return { x: b.vx - w * r.z, z: b.vz + w * r.x };
}

/** Resolve contact velocity, including torque from off-center impacts and friction. */
export function solveRigidContact(
  a: RigidBody,
  sa: Shape,
  ia: number,
  b: RigidBody,
  sb: Shape,
  ib: number,
  bounce = 0.08,
  friction = 0.4,
): number {
  const c = rigidContact(a, sa, b, sb),
    sum = ia + ib;
  if (!c || sum <= 0) return 0;
  const n = { x: c.nx, z: c.nz },
    t = { x: -n.z, z: n.x };
  const ra = subtract(c, a),
    rb = subtract(c, b);
  const aa = inverseInertia(a, sa, ia),
    ab = inverseInertia(b, sb, ib);
  const correction = (Math.max(0, c.penetration - 0.001) * 0.85) / sum;
  a.x -= n.x * correction * ia;
  a.z -= n.z * correction * ia;
  b.x += n.x * correction * ib;
  b.z += n.z * correction * ib;
  const relative = () => subtract(pointVelocity(b, rb), pointVelocity(a, ra));
  const apply = (axis: Vec, j: number) => {
    a.vx -= axis.x * j * ia;
    a.vz -= axis.z * j * ia;
    b.vx += axis.x * j * ib;
    b.vz += axis.z * j * ib;
    if (a.spin !== undefined) a.spin = clamp(a.spin - cross(ra, axis) * j * aa, -10, 10);
    if (b.spin !== undefined) b.spin = clamp(b.spin + cross(rb, axis) * j * ab, -10, 10);
  };
  const effective = (axis: Vec) => sum + cross(ra, axis) ** 2 * aa + cross(rb, axis) ** 2 * ab;
  const closing = dot(relative(), n);
  if (closing >= 0) return 0;
  const impulse = (-(1 + (closing < -1 ? bounce : 0)) * closing) / effective(n);
  apply(n, impulse);
  apply(t, clamp(-dot(relative(), t) / effective(t), -impulse * friction, impulse * friction));
  return impulse;
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
