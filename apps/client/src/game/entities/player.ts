import type { PhysicsBody } from '../../engine/physics/body.js';

export type Input = { x: number; z: number; grab: number; dash: number; stabilize: number };
export type Player = PhysicsBody & {
  held: number;
  energy: number;
  grab: number;
  dash: number;
  stabilize: number;
  cooldown: number;
  facingX: number;
  facingZ: number;
};
export const EMPTY_INPUT: Input = { x: 0, z: 0, grab: 0, dash: 0, stabilize: 0 };
