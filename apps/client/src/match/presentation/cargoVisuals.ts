import { TERMINALS, type Kind, type Parcel, type StationKind } from '@parcel-panic/game';
import type { BoxCommand, Color } from '@parcel-panic/engine/browser';
import { rgb } from './arenaVisuals.js';

const ink = rgb('#263746');
const steel = rgb('#879fae');
const cream = rgb('#fff4db');
const blue = rgb('#79dafa');
const red = rgb('#f1684c');
const amber = rgb('#ffbf58');
const green = rgb('#79d499');
const violet = rgb('#a486f1');
const materials: Record<Kind, Color> = {
  standard: rgb('#d8b984'),
  heavy: rgb('#526779'),
  magnet: rgb('#738098'),
  volatile: rgb('#a9634b'),
  slippery: rgb('#b2d8e2'),
  reactor: rgb('#585271'),
  fragile: rgb('#b4dce4'),
};

/** World-space, unrotated cargo parts. Destination labels are separate from cargo materials. */
export function cargoModel(c: Parcel, t: number, station: StationKind | null): BoxCommand[] {
  const r = c.kind === 'heavy' ? 0.75 : 0.52;
  const h = c.kind === 'slippery' ? 0.54 : r * 1.66;
  const bottom = 0.035 + 0.018 * Math.sin(t * 6 + c.id);
  const top = bottom + h;
  const target = rgb(TERMINALS[c.target].color);
  const parts: BoxCommand[] = [];
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    d: number,
    color: Color,
    bevel = 0,
  ) => {
    parts.push([c.x + x, y, c.z + z, w, height, d, color, 0, bevel]);
  };
  box(0, bottom + h / 2, 0, r * 2, h, r * 2, materials[c.kind], 0.09);
  box(0, bottom + 0.075, 0, r * 2.02, 0.15, r * 2.02, ink, 0.025);
  box(0, top - 0.09, 0, r * 2.03, 0.18, r * 2.03, target, 0.035);
  // A contrasting top label keeps the A/B/C tally marks readable on every material.
  box(0, top + 0.027, r * 0.32, r * 1.45, 0.055, r * 0.64, ink);
  for (let i = 0; i <= c.target; i++) {
    box((i - c.target / 2) * 0.19, top + 0.067, r * 0.32, 0.12, 0.025, 0.26, cream);
  }
  box(0, bottom + h * 0.45, r + 0.01, r * 1.2, h * 0.32, 0.025, target);
  switch (c.kind) {
    case 'standard':
      box(0, top + 0.045, -r * 0.45, r * 1.55, 0.09, r * 0.3, cream);
      break;
    case 'heavy':
      for (const x of [-r * 0.76, r * 0.76]) {
        box(x, bottom + h * 0.5, 0, 0.22, h, r * 2.04, steel);
        box(x, top + 0.08, -r * 0.42, 0.22, 0.16, 0.5, amber, 0.025);
      }
      break;
    case 'magnet':
      box(0, top + 0.08, -r * 0.45, 0.72, 0.16, 0.32, ink);
      box(-0.26, top + 0.26, -r * 0.45, 0.18, 0.36, 0.32, blue, 0.025);
      box(0.26, top + 0.26, -r * 0.45, 0.18, 0.36, 0.32, red, 0.025);
      break;
    case 'volatile': {
      box(0, top + 0.09, -r * 0.43, 0.49, 0.18, 0.42, ink, 0.045);
      const hot = c.heat > 6;
      const lamp = hot ? (Math.sin(t * 8) > 0 ? red : amber) : green;
      box(0, top + 0.23, -r * 0.43, 0.31, 0.16, 0.29, lamp, 0.045);
      break;
    }
    case 'slippery':
      for (const x of [-r * 0.7, r * 0.7]) {
        box(x, bottom + 0.06, 0, 0.16, 0.12, r * 2.05, steel, 0.02);
      }
      box(0, top + 0.045, -r * 0.45, 0.72, 0.09, 0.28, blue);
      break;
    case 'reactor': {
      const core =
        c.work >= 1
          ? green
          : station === 'packer'
            ? amber
            : station === 'volatile'
              ? blue
              : violet;
      box(0, top + 0.12, -r * 0.36, 0.72, 0.24, 0.48, ink, 0.05);
      box(0, top + 0.34, -r * 0.36, 0.36, 0.32, 0.36, core, 0.09);
      for (const x of [-0.32, 0.32]) {
        box(x, top + 0.22, -r * 0.36, 0.12, 0.44, 0.48, steel);
      }
      break;
    }
    case 'fragile':
      for (const x of [-r * 0.84, r * 0.84]) {
        box(x, bottom + h / 2, 0, 0.13, h, r * 2.02, c.work >= 1 ? ink : cream);
      }
      box(0, top + 0.05, -r * 0.43, 0.62, 0.1, 0.34, c.damage > 0 ? red : blue);
      break;
  }
  return parts;
}
