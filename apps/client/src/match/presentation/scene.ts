import {
  STATIONS,
  TERMINALS,
  GATE,
  BARRIERS,
  SWITCH,
  type Parcel,
  type Player,
  type World,
} from '@parcel-panic/game';
import type { BoxCommand, Color, RenderScene } from '@parcel-panic/engine/browser';

const rgb = (h: string): Color => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];
const C = {
  cream: rgb('#f6e9cb'),
  sand: rgb('#e4cd9e'),
  floor: rgb('#f3dfb7'),
  seam: rgb('#d9c69f'),
  navy: rgb('#34485c'),
  steel: rgb('#7794a7'),
  shadow: rgb('#c2b18f'),
  white: rgb('#fff8e9'),
  ink: rgb('#28394e'),
  orange: rgb('#f49d36'),
  teal: rgb('#37bfcb'),
  violet: rgb('#9975e4'),
  green: rgb('#6fc884'),
  red: rgb('#ee6951'),
  blue: rgb('#74d9ff'),
};
class SceneBuilder {
  private boxes: BoxCommand[] = [];
  private groundCount = 0;

  private box(x: number, y: number, z: number, w: number, h: number, d: number, color: Color) {
    this.boxes.push([x, y, z, w, h, d, color]);
  }
  private shadow(x: number, z: number, r: number) {
    this.box(x, 0.016, z, r * 2, 0.016, r * 1.65, C.shadow);
  }
  private rotateFrom(start: number, x: number, z: number, yaw: number) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (let i = start; i < this.boxes.length; i++) {
      const b = this.boxes[i],
        dx = b[0] - x,
        dz = b[2] - z;
      b[0] = x + dx * c - dz * s;
      b[2] = z + dx * s + dz * c;
      b[7] = yaw;
    }
  }
  private mark(x: number, y: number, z: number, target: number, scale = 1) {
    for (let i = 0; i <= target; i++) {
      this.box(
        x + (i - target / 2) * 0.22 * scale,
        y,
        z,
        0.14 * scale,
        0.035,
        0.42 * scale,
        C.white,
      );
    }
  }
  private parcel(c: Parcel, t: number) {
    const r = c.kind === 'heavy' ? 0.75 : 0.52;
    const color = rgb(TERMINALS[c.target].color);
    const y = r * 0.83 + 0.018 * Math.sin(t * 6 + c.id);
    this.shadow(c.x, c.z, r * 1.2);
    const start = this.boxes.length;
    this.box(c.x, y, c.z, r * 2, r * 1.66, r * 2, color);
    this.box(c.x, y - r * 0.56, c.z, r * 2.03, 0.14, r * 2.03, C.navy);
    this.box(c.x, y + r * 0.82, c.z, r * 1.9, 0.11, r * 1.9, C.cream);
    this.box(c.x + r * 0.45, y + r * 0.92, c.z, r * 0.18, 0.055, r * 1.76, C.navy);
    this.mark(c.x - r * 0.27, y + r * 0.94, c.z, c.target, 0.9);
    this.box(c.x, y, c.z + r + 0.01, r * 1.05, r * 0.66, 0.036, C.white);
    if (c.kind === 'heavy') {
      for (const z of [-0.48, 0.48]) this.box(c.x, y, c.z + z, r * 2.04, r * 1.78, 0.14, C.navy);
      for (const x of [-r, r]) this.box(c.x + x, y + 0.08, c.z, 0.22, 0.24, 0.45, C.steel);
    }
    if (c.kind === 'magnet') {
      this.box(c.x, y + r * 1.12, c.z, 0.63, 0.12, 0.38, C.violet);
      this.box(c.x - 0.24, y + r * 1.32, c.z, 0.16, 0.32, 0.34, C.blue);
      this.box(c.x + 0.24, y + r * 1.32, c.z, 0.16, 0.32, 0.34, C.red);
    }
    if (c.kind === 'volatile') {
      this.box(c.x, y + r * 1.1, c.z, 0.36, 0.22, 0.36, C.ink);
      this.box(
        c.x,
        y + r * 1.35,
        c.z,
        0.27,
        0.18,
        0.27,
        c.heat > 6 && Math.sin(t * 14) > 0 ? C.white : C.red,
      );
    }
    if (c.kind === 'slippery') {
      this.box(c.x, y - r * 0.6, c.z, r * 1.8, 0.13, r * 2.2, C.blue);
      this.box(c.x, y + r * 1.03, c.z, r * 1.3, 0.12, r * 0.38, C.blue);
    }
    this.rotateFrom(start, c.x, c.z, c.angle);
    if (c.kind === 'magnet' || c.kind === 'volatile') {
      const h = y + r * 1.6 + 0.12;
      this.box(c.x, h, c.z, r * 1.7, 0.09, 0.15, C.ink);
      if (c.work > 0)
        this.box(
          c.x - r * 0.8 * (1 - c.work),
          h + 0.01,
          c.z,
          r * 1.6 * c.work,
          0.11,
          0.17,
          C.green,
        );
      this.box(
        c.x,
        h + 0.15,
        c.z,
        0.13,
        0.13,
        0.13,
        c.work === 1 ? C.green : c.kind === 'magnet' ? C.violet : C.blue,
      );
    }
  }
  private robot(p: Player, i: number, t: number, w: World | null) {
    const color = i ? C.teal : C.orange;
    const speed = Math.hypot(p.vx, p.vz);
    const bob = Math.sin(t * (speed > 0.5 ? 15 : 3) + i) * (speed > 0.5 ? 0.055 : 0.022);
    this.shadow(p.x, p.z, 0.62);
    const start = this.boxes.length;
    this.box(p.x, 0.4 + bob, p.z, 0.78, 0.64, 0.72, color);
    this.box(p.x, 0.37 + bob, p.z + 0.37, 0.44, 0.25, 0.04, C.cream);
    this.box(p.x, 0.91 + bob, p.z, 0.9, 0.53, 0.8, color);
    this.box(p.x, 0.91 + bob, p.z + 0.411, 0.71, 0.31, 0.035, C.ink);
    for (const x of [-0.17, 0.17]) {
      this.box(
        p.x + x,
        0.93 + bob,
        p.z + 0.436,
        0.12,
        Math.sin(t * 2 + i) > 0.995 ? 0.035 : 0.15,
        0.025,
        C.white,
      );
      this.box(
        p.x + x * 1.45,
        0.12,
        p.z + Math.sin(t * 15 + x * 10) * Math.min(speed * 0.015, 0.1),
        0.29,
        0.24,
        0.47,
        C.navy,
      );
    }
    for (const side of [-1, 1]) {
      this.box(p.x + side * 0.51, 0.43 + bob, p.z, 0.18, 0.34, 0.29, C.steel);
      this.box(p.x + side * 0.51, 0.27 + bob, p.z + 0.08, 0.25, 0.17, 0.28, C.cream);
    }
    this.box(p.x, 1.26 + bob, p.z, 0.07, 0.23, 0.07, C.navy);
    this.box(p.x, 1.41 + bob, p.z, 0.18, 0.16, 0.18, color);
    this.rotateFrom(start, p.x, p.z, Math.atan2(-p.facingX, p.facingZ));
    this.box(p.x + p.facingX * 0.57, 0.045, p.z + p.facingZ * 0.57, 0.26, 0.07, 0.26, color);
    const held = w?.parcels.find((c) => c.id === p.held);
    if (held) {
      for (let n = 1; n < 8; n++) {
        const f = n / 8;
        this.box(
          p.x + (held.x - p.x) * f,
          0.35 + 0.045 * Math.sin(t * 15 - n),
          p.z + (held.z - p.z) * f,
          0.1,
          0.1,
          0.1,
          color,
        );
      }
    }
    if (p.cooldown > 0.35 && speed > 5) {
      for (let j = 1; j <= 3; j++) {
        this.box(
          p.x - p.facingX * j * 0.25,
          0.14,
          p.z - p.facingZ * j * 0.25,
          0.17,
          0.11,
          0.17,
          C.white,
        );
      }
    }
  }
  private equipment(w: World | null, t: number) {
    const open = w ? w.gateTime > 0 : Math.sin(t) > -0.3;
    for (const b of BARRIERS) {
      this.box(b.x, 0.25, b.z, b.halfX * 2, 0.5, b.halfZ * 2, C.steel);
      this.box(b.x, 0.55, b.z, b.halfX * 2, 0.1, b.halfZ * 2, C.orange);
      for (let i = -1; i <= 1; i++)
        this.box(b.x + i * 0.65, 0.62, b.z, 0.27, 0.04, b.halfZ * 2, C.navy);
    }
    this.box(GATE.x, 0.04, GATE.z, GATE.halfX * 2, 0.08, 0.55, open ? C.green : C.red);
    if (!open) {
      this.box(GATE.x, 0.48, GATE.z, GATE.halfX * 2, 0.96, GATE.halfZ * 2, C.orange);
      for (let x = -1.2; x <= 1.2; x += 0.4)
        this.box(x, 0.5, GATE.z + 0.28, 0.09, 0.85, 0.035, C.navy);
    }
    for (const x of [-GATE.halfX, GATE.halfX]) {
      this.box(x, 0.8, GATE.z, 0.2, 1.6, 0.44, C.navy);
      this.box(x, 1.66, GATE.z, 0.3, 0.18, 0.4, open ? C.green : C.red);
    }
    const pressed = w?.players.some(
      (p) => Math.hypot(p.x - SWITCH.x, p.z - SWITCH.z) <= SWITCH.radius,
    );
    this.box(SWITCH.x, 0.065, SWITCH.z, 1.8, 0.13, 1.8, C.navy);
    this.box(SWITCH.x, pressed ? 0.14 : 0.22, SWITCH.z, 1.5, 0.15, 1.5, open ? C.green : C.orange);
    this.box(SWITCH.x, pressed ? 0.23 : 0.31, SWITCH.z, 0.18, 0.035, 1.1, C.white);
    this.box(SWITCH.x, pressed ? 0.23 : 0.31, SWITCH.z, 1.1, 0.035, 0.18, C.white);
    for (let i = 0; i < 6; i++)
      this.box(
        SWITCH.x + ((GATE.x - SWITCH.x) * i) / 6,
        0.026,
        SWITCH.z + ((GATE.z - SWITCH.z) * i) / 6,
        0.18,
        0.022,
        0.18,
        open ? C.green : C.steel,
      );
  }

  build(w: World | null, t: number): RenderScene {
    this.box(0, -0.53, 0, 23.1, 0.9, 16.1, C.navy);
    this.box(0, -0.13, 0, 22.8, 0.25, 15.8, C.sand);
    this.box(0, -0.045, 0, 22, 0.09, 15, C.floor);
    for (let x = -10; x <= 10; x += 2) this.box(x, 0.005, 0, 0.025, 0.015, 15, C.seam);
    for (let z = -7; z <= 7; z += 2) this.box(0, 0.006, z, 22, 0.016, 0.025, C.seam);
    this.groundCount = this.boxes.length;
    for (const x of [-11.1, 11.1]) {
      this.box(x, 0.12, 0, 0.22, 0.24, 15.5, C.steel);
      for (let z = -7; z < 8; z += 2) {
        this.box(x, 0.27, z, 0.36, 0.36, 0.4, C.cream);
        this.box(x, 0.49, z, 0.33, 0.1, 0.35, C.orange);
      }
    }
    for (const z of [-7.65, 7.65]) {
      this.box(0, 0.12, z, 22.4, 0.24, 0.23, C.steel);
      for (let x = -10; x < 11; x += 2) this.box(x, 0.28, z, 0.65, 0.1, 0.27, C.orange);
    }
    for (let i = 0; i < TERMINALS.length; i++) {
      const term = TERMINALS[i],
        color = rgb(term.color);
      this.box(term.x, 0.045, term.z, 3.1, 0.09, 3.1, color);
      this.box(term.x, 0.105, term.z, 2.72, 0.1, 2.72, C.cream);
      this.mark(term.x, 0.18, term.z, i, 2.5);
      for (const x of [-1.55, 1.55]) {
        this.box(term.x + x, 0.48, term.z - 1.25, 0.32, 0.95, 0.37, C.steel);
        this.box(term.x + x, 0.98, term.z - 1.25, 0.44, 0.15, 0.45, color);
      }
      this.box(term.x, 1.15, term.z - 1.25, 3.55, 0.38, 0.45, color);
      this.mark(term.x, 1.36, term.z - 1.25, i, 2);
    }
    for (const station of STATIONS) {
      const color = rgb(station.color);
      this.box(station.x, 0.035, station.z, 3.35, 0.07, 3.35, color);
      this.box(station.x, 0.08, station.z, 2.9, 0.09, 2.9, C.cream);
      for (const x of [-1.45, 1.45]) {
        this.box(station.x + x, 0.16, station.z, 0.14, 0.1, 2.9, color);
        this.box(station.x + x, 0.14, station.z - 1.5, 0.25, 0.15, 0.25, C.navy);
      }
      const active = w?.parcels.some(
        (c) =>
          c.kind === station.kind &&
          c.work < 1 &&
          Math.hypot(c.x - station.x, c.z - station.z) < station.radius,
      );
      for (let n = 0; n < 5; n++) {
        this.box(
          station.x + (n - 2) * 0.46,
          0.145,
          station.z - 1.45,
          0.3,
          0.065,
          0.12,
          active && Math.sin(t * 8 - n) > 0 ? C.green : color,
        );
      }
      // Distinct floor pictograms: scanner bars and cooling cross.
      this.box(station.x, 0.15, station.z, 1.35, 0.04, 0.16, color);
      if (station.kind === 'volatile')
        this.box(station.x, 0.15, station.z, 0.16, 0.04, 1.35, color);
      else
        for (const x of [-0.5, 0, 0.5])
          this.box(station.x + x, 0.15, station.z, 0.11, 0.04, 1, color);
    }
    this.equipment(w, t);
    this.box(0, 0.04, 5.9, 20.1, 0.08, 1.9, C.navy);
    for (let x = -9.75; x < 10; x += 0.75) {
      this.box(x, 0.105, 5.9, 0.14, 0.08, 1.76, C.steel);
      this.box(x, 0.13, 6.54 - ((t * 0.9) % 1.5), 0.12, 0.035, 0.24, C.orange);
    }
    if (w) {
      for (const c of w.parcels) this.parcel(c, t);
      w.players.forEach((p, i) => this.robot(p, i, t, w));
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
            angle: 0.18 * i,
            spin: 0,
            work: 0.65,
            carrier: -1,
            assists: 0,
          },
          t,
        );
      for (let i = 0; i < 2; i++)
        this.robot(
          {
            x: 2 + i * 2.7 + Math.sin(t * 0.8 + i) * 0.6,
            z: 0.4 + i * 2,
            vx: 0.7,
            vz: 0,
            held: -1,
            energy: 100,
            grab: 0,
            dash: 0,
            stabilize: 0,
            cooldown: 0,
            facingX: 0,
            facingZ: 1,
          },
          i,
          t,
          null,
        );
    }
    return { boxes: this.boxes, groundCount: this.groundCount };
  }
}

export function buildScene(w: World | null, t: number): RenderScene {
  return new SceneBuilder().build(w, t);
}
