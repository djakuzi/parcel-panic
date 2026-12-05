import type { Kind } from '../config/game.js';
import type { PhysicsBody } from '@parcel-panic/engine';

export type Parcel = PhysicsBody & {
  id: number;
  kind: Kind;
  target: number;
  heat: number;
  age: number;
  angle: number;
  spin: number;
  work: number;
  carrier: number;
  assists: number;
};
export const mass = (p: Parcel) => (p.kind === 'heavy' ? 3.4 : p.kind === 'magnet' ? 1.6 : 1);
export const radius = (p: Parcel) => (p.kind === 'heavy' ? 0.75 : 0.52);
