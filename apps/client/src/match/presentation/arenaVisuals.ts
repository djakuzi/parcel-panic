import type { ArenaId } from '@parcel-panic/game';
import type { BoxCommand, Color } from '@parcel-panic/engine/browser';

export const rgb = (h: string): Color => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

type ArenaVisual = {
  deck: Color;
  floor: Color;
  seam: Color;
  frame: Color;
  metal: Color;
  accent: Color;
  panel: Color;
  background: Color;
};

export const ARENA_VISUALS: Record<ArenaId, ArenaVisual> = {
  sector07: {
    deck: rgb('#c6a16b'),
    floor: rgb('#f2dfb9'),
    seam: rgb('#cfb78b'),
    frame: rgb('#334b58'),
    metal: rgb('#8f9e9e'),
    accent: rgb('#edaa46'),
    panel: rgb('#fff1d7'),
    background: rgb('#c7dde0'),
  },
  factory: {
    deck: rgb('#657e85'),
    floor: rgb('#bdcfd3'),
    seam: rgb('#9daeb5'),
    frame: rgb('#354a56'),
    metal: rgb('#8aa5ae'),
    accent: rgb('#e7bc52'),
    panel: rgb('#e6f1f0'),
    background: rgb('#aabfc7'),
  },
  reactor: {
    deck: rgb('#655b80'),
    floor: rgb('#b9b6cc'),
    seam: rgb('#958fae'),
    frame: rgb('#32354d'),
    metal: rgb('#838aab'),
    accent: rgb('#b48df5'),
    panel: rgb('#eee9ff'),
    background: rgb('#aaa9c2'),
  },
};

/** Low-profile perimeter equipment, outside the playable bounds. */
export function perimeterDecor(id: ArenaId): BoxCommand[] {
  const v = ARENA_VISUALS[id];
  const boxes: BoxCommand[] = [];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: Color) =>
    boxes.push([x, y, z, w, h, d, color]);
  for (const x of [-8, 0, 8]) {
    box(x, 0.12, -8, 2.6, 0.42, 0.65, v.frame);
    if (id === 'sector07') {
      box(x, 0.55, -8, 1.85, 0.56, 0.6, v.deck);
      for (const dx of [-0.65, 0.65]) box(x + dx, 0.55, -8, 0.14, 0.6, 0.65, v.accent);
      box(x, 0.86, -8, 1.85, 0.07, 0.6, v.panel);
    } else if (id === 'factory') {
      box(x, 0.6, -8, 2.3, 0.6, 0.6, v.metal);
      for (const dx of [-0.7, 0, 0.7]) box(x + dx, 0.65, -7.68, 0.3, 0.35, 0.035, v.frame);
      box(x, 0.94, -8, 2.3, 0.08, 0.6, v.accent);
    } else {
      box(x, 0.65, -8, 1.8, 0.72, 0.6, v.frame);
      for (const dx of [-0.52, 0, 0.52]) box(x + dx, 0.68, -7.67, 0.25, 0.44, 0.045, v.accent);
      box(x, 1.04, -8, 1.8, 0.12, 0.6, v.metal);
    }
  }
  return boxes;
}
