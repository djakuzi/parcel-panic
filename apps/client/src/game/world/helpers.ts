import type { World } from './types.js';

export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export const notice = (w: World, message: string) => {
  w.notice = message;
  w.noticeTime = 2.8;
};
export function random(w: World) {
  w.seed = (Math.imul(1664525, w.seed) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}
