import type { PhysicsBody } from '../physics/body.js';

export const blendBody = <T extends PhysicsBody>(x: T | undefined, y: T, t: number): T =>
  x ? { ...y, x: x.x + (y.x - x.x) * t, z: x.z + (y.z - x.z) * t } : y;
