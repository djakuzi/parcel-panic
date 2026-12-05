import { TERMINALS } from '../scenes/sector07.js';
import type { World } from '../world/types.js';
import type { Parcel } from '../entities/parcel.js';
import type { BoxCommand, Color, RenderScene } from '../../engine/renderer/types.js';

const rgb = (h: string): Color => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];
const C = {
  floor: rgb('#253943'),
  dark: rgb('#14232d'),
  edge: rgb('#3e5966'),
  white: rgb('#dce9e7'),
  blue: rgb('#72c9f2'),
  black: rgb('#0b1b27'),
  orange: rgb('#fbb75c'),
  red: rgb('#fa6a73'),
};
class SceneBuilder {
  private boxes: BoxCommand[] = [];
  private groundCount = 0;

  private box(x: number, y: number, z: number, w: number, h: number, d: number, color: Color) {
    this.boxes.push([x, y, z, w, h, d, color]);
  }
  private shadow(x: number, z: number, r: number) {
    this.box(x, 0.018, z, r * 2, 0.018, r * 1.65, C.black);
  }
  private parcel(c: Parcel, t: number) {
    const r = c.kind === 'heavy' ? 0.73 : 0.49;
    const color = rgb(TERMINALS[c.target].color);
    const y = r * 0.85 + 0.035 * Math.sin(t * 4 + c.id);
    this.shadow(c.x, c.z, r * 1.25);
    this.box(c.x, y, c.z, r * 2, r * 1.7, r * 2, color);
    this.box(c.x, y + r * 0.86, c.z, r * 1.6, 0.06, r * 1.6, C.dark);
    this.box(c.x, y + r * 0.92, c.z, r * 0.3, 0.07, r * 1.6, color);
    this.box(c.x + r + 0.01, y, c.z, 0.035, r * 0.8, r * 0.85, C.dark);
    if (c.kind === 'heavy') {
      for (const z of [-0.5, 0.5]) this.box(c.x, y, c.z + z, r * 2.04, r * 1.76, 0.1, C.dark);
    }
    if (c.kind === 'magnet') {
      this.box(c.x, y + r * 0.99, c.z, 0.48, 0.19, 0.25, C.blue);
      this.box(c.x - 0.3, y + r * 0.99, c.z, 0.15, 0.19, 0.45, C.white);
      this.box(c.x + 0.3, y + r * 0.99, c.z, 0.15, 0.19, 0.45, C.red);
    }
    if (c.kind === 'volatile') {
      this.box(
        c.x,
        y + r * 1.03,
        c.z,
        0.36,
        0.22,
        0.36,
        c.heat > 6 && Math.sin(t * 14) > 0 ? C.white : C.red,
      );
      this.box(c.x, y + r * 1.2, c.z, 0.13, 0.18, 0.13, C.orange);
    }
    if (c.kind === 'slippery') this.box(c.x, y + r * 1.03, c.z, r * 1.25, 0.12, r * 0.38, C.white);
  }
  build(w: World | null, t: number): RenderScene {
    this.box(0, -0.38, 0, 22.6, 0.75, 15.6, C.dark);
    this.box(0, -0.045, 0, 22, 0.09, 15, C.floor);
    for (let x = -10; x <= 10; x += 2) this.box(x, 0.005, 0, 0.025, 0.015, 15, C.edge);
    for (let z = -7; z <= 7; z += 2) this.box(0, 0.006, z, 22, 0.016, 0.025, C.edge);
    this.groundCount = this.boxes.length;
    for (const x of [-11.1, 11.1]) {
      this.box(x, 0.16, 0, 0.22, 0.32, 15.5, C.edge);
      for (let z = -7; z < 8; z += 2) this.box(x, 0.38, z, 0.4, 0.28, 0.42, C.dark);
    }
    for (const z of [-7.65, 7.65]) {
      this.box(0, 0.16, z, 22.4, 0.32, 0.23, C.edge);
      for (let x = -10; x < 11; x += 2) this.box(x, 0.34, z, 0.65, 0.1, 0.27, C.orange);
    }
    for (const term of TERMINALS) {
      const color = rgb(term.color);
      this.box(term.x, 0.045, term.z, 3.1, 0.09, 3.1, color);
      this.box(term.x, 0.105, term.z, 2.7, 0.1, 2.7, C.dark);
      for (const x of [-1.55, 1.55]) {
        this.box(term.x + x, 0.48, term.z - 1.25, 0.23, 0.95, 0.23, color);
        this.box(term.x + x, 0.98, term.z - 1.25, 0.35, 0.1, 0.35, C.white);
      }
      this.box(term.x, 1.05, term.z - 1.25, 3.35, 0.19, 0.26, color);
      this.box(term.x, 0.18, term.z, 1.8, 0.04, 0.09, color);
    }
    for (let x = -8; x <= 8; x += 2) {
      this.box(x, 0.06, 6.7, 1.8, 0.12, 0.48, C.dark);
      this.box(x, 0.13, 6.7, 0.12, 0.08, 0.48, C.orange);
    }
    if (w) {
      for (const c of w.parcels) this.parcel(c, t);
      for (let i = 0; i < w.players.length; i++) {
        const p = w.players[i];
        const color = i ? C.blue : C.white;
        this.shadow(p.x, p.z, 0.61);
        this.box(p.x, 0.45, p.z, 0.72, 0.82, 0.64, color);
        this.box(p.x, 0.99, p.z, 0.78, 0.53, 0.73, color);
        this.box(p.x, 0.99, p.z + 0.376, 0.58, 0.24, 0.025, C.black);
        this.box(p.x + 0.4, 0.45, p.z, 0.15, 0.52, 0.22, C.edge);
        this.box(p.x - 0.4, 0.45, p.z, 0.15, 0.52, 0.22, C.edge);
        for (const x of [-0.2, 0.2]) {
          this.box(p.x + x, 0.11, p.z, 0.25, 0.22, 0.43, C.dark);
          this.box(p.x + x, 0.99, p.z + 0.392, 0.1, 0.1, 0.02, C.blue);
        }
        this.box(p.x + p.facingX * 0.58, 0.06, p.z + p.facingZ * 0.58, 0.22, 0.08, 0.22, C.orange);
        const held = w.parcels.find((c) => c.id === p.held);
        if (held) {
          for (let n = 1; n < 7; n++) {
            const f = n / 7;
            this.box(
              p.x + (held.x - p.x) * f,
              0.38,
              p.z + (held.z - p.z) * f,
              0.1,
              0.1,
              0.1,
              C.orange,
            );
          }
        }
      }
    } else {
      for (let i = 0; i < 5; i++)
        this.parcel(
          {
            id: i,
            kind: ['standard', 'heavy', 'magnet', 'volatile', 'slippery'][i] as Parcel['kind'],
            target: i % 3,
            x: -5 + i * 2.5,
            z: 2 + Math.sin(i) * 1.5,
            vx: 0,
            vz: 0,
            age: 0,
            heat: 0,
          },
          t,
        );
    }
    return { boxes: this.boxes, groundCount: this.groundCount };
  }
}

export function buildScene(w: World | null, t: number): RenderScene {
  return new SceneBuilder().build(w, t);
}
