import { TERMINALS, PROCESSOR, DIVIDERS } from '@parcel-panic/game';
import type { World, Parcel, Player } from '@parcel-panic/game';
import type { BoxCommand, Color, RenderScene } from '@parcel-panic/engine/browser';

const rgb = (h: string): Color => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];
const C = {
  floor: rgb('#e9dec3'),
  tile: rgb('#f8edd4'),
  line: rgb('#c3bda9'),
  base: rgb('#74a5b5'),
  dark: rgb('#425c70'),
  white: rgb('#fff7e5'),
  blue: rgb('#4cc4e1'),
  black: rgb('#253f51'),
  shadow: rgb('#b6b3a2'),
  orange: rgb('#ffa142'),
  red: rgb('#e85d69'),
  green: rgb('#79d198'),
  purple: rgb('#9a80d7'),
};

class SceneBuilder {
  private boxes: BoxCommand[] = [];
  private groundCount = 0;

  private box(x: number, y: number, z: number, w: number, h: number, d: number, color: Color) {
    this.boxes.push([x, y, z, w, h, d, color]);
  }

  private shadow(x: number, z: number, r: number) {
    this.box(x, 0.024, z, r * 2, 0.014, r * 1.65, C.shadow);
  }

  private symbol(target: number, x: number, y: number, z: number, r: number) {
    // The three addresses use different silhouettes, not only colour.
    this.box(x, y, z, r * 0.62, 0.045, r * 0.15, C.white);
    if (target >= 1) this.box(x, y, z, r * 0.15, 0.045, r * 0.62, C.white);
    if (target === 2) {
      this.box(x - r * 0.27, y, z, r * 0.1, 0.045, r * 0.62, C.white);
      this.box(x + r * 0.27, y, z, r * 0.1, 0.045, r * 0.62, C.white);
    }
  }

  private parcel(c: Parcel, t: number) {
    const r = c.kind === 'heavy' ? 0.73 : 0.49;
    const color = rgb(TERMINALS[c.target].color);
    const y = r * 0.86;
    this.shadow(c.x, c.z, r * 1.18);
    this.box(c.x, y, c.z, r * 2, r * 1.65, r * 2, color);
    this.box(c.x, y + r * 0.84, c.z, r * 1.9, 0.09, r * 1.9, color);
    this.box(c.x, y, c.z + r + 0.005, r * 1.52, r * 0.65, 0.025, C.white);
    this.box(c.x, y, c.z + r + 0.023, r * 0.78, r * 0.16, 0.02, C.dark);
    this.box(c.x, y + r * 0.93, c.z, r * 1.15, 0.045, r * 0.9, C.dark);
    this.symbol(c.target, c.x, y + r * 1.02, c.z, r);
    if (c.kind === 'heavy') {
      for (const z of [-0.48, 0.48]) this.box(c.x, y, c.z + z, r * 2.04, r * 1.8, 0.11, C.dark);
    }
    if (c.kind === 'magnet') {
      this.box(c.x, y + r * 1.14, c.z, 0.42, 0.2, 0.22, C.blue);
      this.box(c.x - 0.28, y + r * 1.14, c.z, 0.14, 0.2, 0.4, C.blue);
      this.box(c.x + 0.28, y + r * 1.14, c.z, 0.14, 0.2, 0.4, C.red);
    }
    if (c.kind === 'volatile') {
      this.box(c.x, y + r * 1.18, c.z, 0.34, 0.24, 0.34, c.heat > 6 && Math.sin(t * 14) > 0 ? C.white : C.red);
      this.box(c.x, y + r * 1.5, c.z, 0.14, 0.12, 0.14, C.orange);
    }
    if (c.kind === 'slippery') this.box(c.x, y + r * 1.13, c.z, r * 1.25, 0.1, 0.12, C.blue);
    if (c.kind === 'sealed') {
      this.box(c.x, y + r * 1.14, c.z, 0.42, 0.22, 0.35, c.processed ? C.green : C.purple);
      this.box(c.x, y + r * 1.43, c.z, 0.19, 0.08, 0.19, c.processed ? C.white : C.orange);
    }
    if (c.flight > 0) {
      for (let i = 1; i < 5; i++) {
        this.box(c.x - c.vx * i * 0.035, 0.22, c.z - c.vz * i * 0.035, 0.16, 0.08, 0.16, C.white);
      }
    }
  }

  private robot(p: Player, i: number, t: number, active: boolean) {
    const color = i ? C.blue : C.orange;
    const speed = Math.min(1, Math.hypot(p.vx, p.vz) / 5);
    const bob = Math.sin(t * 15 + i) * 0.055 * speed;
    this.shadow(p.x, p.z, 0.61);
    this.box(p.x, 0.055, p.z, 1.04, 0.035, 1.04, color);
    this.box(p.x, 0.43 + bob, p.z, 0.76, 0.7, 0.64, color);
    this.box(p.x, 0.92 + bob, p.z, 0.85, 0.48, 0.77, color);
    this.box(p.x, 1.19 + bob, p.z, 0.73, 0.06, 0.65, C.white);
    this.box(p.x, 0.93 + bob, p.z + 0.39, 0.69, 0.29, 0.045, C.black);
    const blink = Math.sin(t * 1.7 + i * 2) > 0.995 ? 0.022 : 0.13;
    for (const x of [-0.17, 0.17]) {
      this.box(p.x + x, 0.94 + bob, p.z + 0.42, 0.13, blink, 0.025, C.white);
      this.box(p.x + x * 1.28, 0.12, p.z + Math.sign(x) * Math.sin(t * 13) * speed * 0.1, 0.27, 0.24, 0.43, C.dark);
      this.box(p.x + x * 2.7, 0.49 + bob, p.z + p.facingZ * (p.held >= 0 ? 0.17 : 0), 0.2, 0.43, 0.25, color);
    }
    this.box(p.x, 1.35 + bob, p.z, 0.06, 0.25, 0.06, C.dark);
    this.box(p.x, 1.49 + bob, p.z, 0.19, 0.19, 0.19, C.white);
    if (active) this.box(p.x + p.facingX * 0.62, 0.08, p.z + p.facingZ * 0.62, 0.21, 0.09, 0.21, C.white);
  }

  build(w: World | null, t: number): RenderScene {
    this.box(0, -0.4, 0, 22.65, 0.75, 15.65, C.base);
    this.box(0, -0.045, 0, 22, 0.09, 15, C.floor);
    for (let x = -10; x <= 10; x += 2) {
      for (let z = -6; z <= 6; z += 2) {
        this.box(x, 0.006, z, 1.95, 0.013, 1.95, (x + z) % 4 === 0 ? C.tile : C.floor);
      }
    }
    this.groundCount = this.boxes.length;
    for (const x of [-11.1, 11.1]) {
      this.box(x, 0.18, 0, 0.22, 0.36, 15.5, C.base);
      for (let z = -7; z < 8; z += 2) this.box(x, 0.4, z, 0.4, 0.28, 0.42, C.white);
    }
    for (const z of [-7.65, 7.65]) {
      this.box(0, 0.18, z, 22.4, 0.36, 0.23, C.base);
      for (let x = -10; x < 11; x += 2) this.box(x, 0.37, z, 0.65, 0.11, 0.27, C.orange);
    }
    for (const [index, term] of TERMINALS.entries()) {
      const color = rgb(term.color);
      this.box(term.x, 0.045, term.z, 3.1, 0.09, 3.1, color);
      this.box(term.x, 0.105, term.z, 2.72, 0.1, 2.72, C.dark);
      this.symbol(index, term.x, 0.18, term.z, 2.7);
      for (const x of [-1.55, 1.55]) {
        this.box(term.x + x, 0.58, term.z - 1.25, 0.28, 1.14, 0.28, color);
        this.box(term.x + x, 1.19, term.z - 1.25, 0.38, 0.12, 0.38, C.white);
      }
      this.box(term.x, 1.28, term.z - 1.25, 3.37, 0.24, 0.35, color);
      this.box(term.x, 1.43, term.z - 1.25, 1.3, 0.1, 0.32, C.white);
    }
    for (const wall of DIVIDERS) {
      this.box(wall.x, 0.36, wall.z, wall.halfX * 2, 0.72, wall.halfZ * 2, C.base);
      this.box(wall.x, 0.76, wall.z, wall.halfX * 2, 0.12, wall.halfZ * 2, C.orange);
      for (const z of [-1.05, 0, 1.05]) this.box(wall.x, 0.84, wall.z + z, 0.72, 0.06, 0.25, C.white);
    }
    this.box(PROCESSOR.x, 0.035, PROCESSOR.z, 3.5, 0.07, 3.5, C.purple);
    this.box(PROCESSOR.x, 0.081, PROCESSOR.z, 3.12, 0.04, 3.12, C.dark);
    for (const d of [-1.37, 1.37]) {
      this.box(d, 0.115, 0, 0.13, 0.04, 2.78, C.purple);
      this.box(0, 0.115, d, 2.78, 0.04, 0.13, C.purple);
    }
    this.box(Math.sin(t * 2) * 1.2, 0.12, 0, 0.055, 0.045, 2.6, C.green);
    this.box(0, 0.029, 5.65, 17.8, 0.055, 1.7, C.dark);
    for (let x = -8; x < 8.5; x += 0.66) {
      const shift = (t * 1.8) % 0.66;
      this.box(x + shift, 0.069, 5.65, 0.36, 0.045, 1.55, C.base);
    }
    for (const z of [4.78, 6.52]) this.box(0, 0.12, z, 17.9, 0.15, 0.13, C.orange);
    if (w) {
      for (const c of w.parcels) this.parcel(c, t);
      for (const [i, p] of w.players.entries()) {
        this.robot(p, i, t, true);
        const held = w.parcels.find((c) => c.id === p.held);
        if (held) {
          for (let n = 1; n < 6; n++) {
            const f = n / 6;
            this.box(p.x + (held.x - p.x) * f, 0.38, p.z + (held.z - p.z) * f, 0.12, 0.12, 0.12, i ? C.blue : C.orange);
          }
        }
      }
    } else {
      for (let i = 0; i < 6; i++) {
        this.parcel({
          id: i,
          kind: ['standard', 'heavy', 'magnet', 'volatile', 'slippery', 'sealed'][i] as Parcel['kind'],
          target: i % 3,
          x: -6 + i * 2.5,
          z: 4.8,
          vx: 0, vz: 0, age: 0, heat: 0, processed: false, flight: 0, lastThrower: -1, relayed: false,
        }, t);
      }
      for (let i = 0; i < 2; i++) this.robot({
        x: 3.8 + i * 2.8 + Math.sin(t * 0.8 + i) * 0.3, z: 0.7 + i * 1.7,
        vx: 0.6, vz: 0, held: -1, energy: 100, grab: 0, dash: 0, stabilize: 0, cooldown: 0, facingX: 0, facingZ: 1,
      }, i, t, false);
    }
    return { boxes: this.boxes, groundCount: this.groundCount };
  }
}

export function buildScene(w: World | null, t: number): RenderScene {
  return new SceneBuilder().build(w, t);
}
