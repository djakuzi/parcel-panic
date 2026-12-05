import type { Kind } from '../../config/configs/game.js';
import type { PhysicsBody } from '../../engine/physics/body.js';

export type Parcel = PhysicsBody & {
  id: number;
  kind: Kind;
  target: number;
  heat: number;
  age: number;
};
export const mass = (p: Parcel) => (p.kind === 'heavy' ? 3.4 : p.kind === 'magnet' ? 1.6 : 1);
export const radius = (p: Parcel) => (p.kind === 'heavy' ? 0.75 : 0.52);
