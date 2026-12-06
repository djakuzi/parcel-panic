import { extent, solveRigidContact, type PhysicsBody, type Shape } from '@parcel-panic/engine';
import { damageFragile } from './orders.js';
import type { Parcel } from '../entities/parcel.js';
import { mass, radius } from '../entities/parcel.js';
import { getArena } from '../scenes/arenas.js';
import type { World } from '../world/types.js';

const robot = { radius: 0.45 };
const shape = (r: number) => ({ halfX: r, halfZ: r });

export function resolveCollisions(w: World) {
  const { bounds: BOUNDS, barriers: BARRIERS, gate: GATE } = getArena(w.arenaId);
  const walls = [
    ...BARRIERS,
    ...(w.gateTime > 0 ? [] : [GATE]),
    { x: -BOUNDS.x - 1, z: 0, halfX: 1, halfZ: BOUNDS.z + 2 },
    { x: BOUNDS.x + 1, z: 0, halfX: 1, halfZ: BOUNDS.z + 2 },
    { x: 0, z: -BOUNDS.z - 1, halfX: BOUNDS.x + 2, halfZ: 1 },
    { x: 0, z: BOUNDS.z + 1, halfX: BOUNDS.x + 2, halfZ: 1 },
  ];
  const solveWalls = (body: PhysicsBody, s: Shape, invMass: number, parcel?: Parcel) => {
    for (const wall of walls) {
      // Static wall data must never be mutated across ticks.
      const impulse = solveRigidContact(
        body,
        s,
        invMass,
        { x: wall.x, z: wall.z, vx: 0, vz: 0 },
        { halfX: wall.halfX, halfZ: wall.halfZ },
        0,
        0.05,
        0.4,
      );
      if (parcel) damageFragile(w, parcel, impulse);
    }
    const lx = BOUNDS.x - extent(body, s, { x: 1, z: 0 }),
      lz = BOUNDS.z - extent(body, s, { x: 0, z: 1 });
    if (Math.abs(body.x) > lx) {
      body.x = Math.sign(body.x) * lx;
      if (body.x * body.vx > 0) body.vx *= -0.2;
    }
    if (Math.abs(body.z) > lz) {
      body.z = Math.sign(body.z) * lz;
      if (body.z * body.vz > 0) body.vz *= -0.2;
    }
  };
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < w.parcels.length; i++) {
      const a = w.parcels[i],
        sa = shape(radius(a));
      for (let j = i + 1; j < w.parcels.length; j++) {
        const b = w.parcels[j];
        const reach = Math.SQRT2 * (radius(a) + radius(b));
        if (Math.abs(a.x - b.x) >= reach || Math.abs(a.z - b.z) >= reach) continue;
        const impulse = solveRigidContact(
          a,
          sa,
          1 / mass(a),
          b,
          shape(radius(b)),
          1 / mass(b),
          a.kind === 'slippery' || b.kind === 'slippery' ? 0.25 : 0.08,
        );
        damageFragile(w, a, impulse);
        damageFragile(w, b, impulse);
      }
      for (const p of w.players) {
        const reach = robot.radius + Math.SQRT2 * radius(a);
        if (Math.abs(a.x - p.x) >= reach || Math.abs(a.z - p.z) >= reach) continue;
        damageFragile(w, a, solveRigidContact(p, robot, 0.5, a, sa, 1 / mass(a)));
      }
      solveWalls(a, sa, 1 / mass(a), a);
    }
    if (w.players.length === 2)
      solveRigidContact(w.players[0], robot, 0.5, w.players[1], robot, 0.5);
    for (const p of w.players) solveWalls(p, robot, 0.5);
  }
  // Final wall pass: later body contacts must not push an earlier parcel outside.
  for (const c of w.parcels) solveWalls(c, shape(radius(c)), 1 / mass(c), c);
}
