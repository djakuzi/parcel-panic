import {
  getArena,
  findGrabTarget,
  movingPlatform,
  stationFault,
  nextStation,
  productionRoute,
  focusPriority,
  flowMultiplier,
  controlActive,
  dualControl,
  dispatchWindow,
  inHandoff,
  isExpress,
  TERMINALS,
  type Parcel,
  type Player,
  type World,
} from '@parcel-panic/game';
import type { BoxCommand, Color, RenderScene, ShadowCommand } from '@parcel-panic/engine/browser';

import { ARENA_VISUALS, perimeterDecor, rgb } from './arenaVisuals.js';
const C = {
  cream: rgb('#fff1d7'),
  sand: rgb('#e4cd9e'),
  navy: rgb('#304b62'),
  steel: rgb('#7794a7'),
  shadow: rgb('#c2b18f'),
  white: rgb('#fff8e9'),
  ink: rgb('#28394e'),
  orange: rgb('#ffad3f'),
  teal: rgb('#34d1cf'),
  violet: rgb('#9975e4'),
  green: rgb('#6fc884'),
  red: rgb('#ee6951'),
  blue: rgb('#74d9ff'),
};
class SceneBuilder {
  private boxes: BoxCommand[] = [];
  private groundCount = 0;
  private shadows: ShadowCommand[] = [];

  private box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    bevel = 0,
  ) {
    this.boxes.push(bevel > 0 ? [x, y, z, w, h, d, color, 0, bevel] : [x, y, z, w, h, d, color]);
  }
  private shadow(x: number, z: number, r: number) {
    this.shadows.push({
      x: x + 0.18,
      z: z + 0.16,
      radiusX: r * 1.4,
      radiusZ: r * 1.1,
      opacity: 0.34,
    });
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
  private parcel(c: Parcel, t: number, w?: World) {
    const station = nextStation(c, w);
    const r = c.kind === 'heavy' ? 0.75 : 0.52;
    const color = rgb(TERMINALS[c.target].color);
    const y = r * 0.83 + 0.018 * Math.sin(t * 6 + c.id);
    this.shadow(c.x, c.z, r * 1.2);
    const start = this.boxes.length;
    this.box(c.x, y, c.z, r * 2, r * 1.66, r * 2, color, 0.13);
    this.box(c.x, y - r * 0.56, c.z, r * 2.03, 0.14, r * 2.03, C.navy, 0.035);
    this.box(c.x, y + r * 0.82, c.z, r * 1.9, 0.11, r * 1.9, C.cream, 0.045);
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
    if (c.kind === 'reactor') {
      this.box(c.x, y + r * 1.15, c.z, 0.65, 0.28, 0.65, C.ink, 0.06);
      this.box(
        c.x,
        y + r * 1.46,
        c.z,
        0.35,
        0.35,
        0.35,
        c.work >= 1
          ? C.green
          : station === 'packer'
            ? C.orange
            : station === 'volatile'
              ? C.blue
              : C.violet,
        0.09,
      );
      for (const x of [-0.31, 0.31]) this.box(c.x + x, y + r * 0.94, c.z, 0.1, 0.2, 0.78, C.steel);
    }
    if (c.kind === 'fragile') {
      this.box(c.x, y + r * 0.95, c.z, 0.72, 0.085, 0.72, c.work >= 1 ? C.cream : C.blue, 0.02);
      for (const x of [-0.37, 0.37])
        this.box(c.x + x, y, c.z, 0.12, r * 1.75, 1.06, c.work >= 1 ? C.navy : C.white, 0.025);
      if (c.damage > 0)
        this.box(c.x, y + r * 1.06, c.z, 0.12 + c.damage * 0.45, 0.065, 0.12, C.red);
    }
    this.rotateFrom(start, c.x, c.z, c.angle);
    if (isExpress(c)) {
      const pulse = 0.14 + Math.sin(t * 7 + c.id) * 0.035;
      this.box(c.x, y + r * 1.75 + 0.45, c.z, pulse, 0.26, pulse, C.orange, 0.025);
    }
    if (productionRoute(c, w).length > 0) {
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
        c.work === 1
          ? C.green
          : station === 'magnet'
            ? C.violet
            : station === 'packer'
              ? C.orange
              : C.blue,
      );
    }
  }
  private robot(p: Player, i: number, t: number, w: World | null) {
    const color = i ? C.teal : C.orange;
    const speed = Math.hypot(p.vx, p.vz);
    const held = w?.parcels.find((c) => c.id === p.held);
    const reach = held ? 0.28 : 0;
    const thrust = p.cooldown > 0.35 && speed > 5;
    const bob = Math.sin(t * (speed > 0.5 ? 15 : 3) + i) * (speed > 0.5 ? 0.055 : 0.022);
    this.shadow(p.x, p.z, 0.62);
    const start = this.boxes.length;
    this.box(p.x, 0.42 + bob, p.z, 0.83, 0.69, 0.75, color, 0.15);
    this.box(p.x, 0.18 + bob, p.z, 0.78, 0.14, 0.76, C.ink, 0.045);
    this.box(p.x, 0.53 + bob, p.z - 0.38, 0.48, 0.27, 0.13, C.navy, 0.05);
    for (const x of [-0.14, 0.14])
      this.box(p.x + x, 0.54 + bob, p.z - 0.455, 0.08, 0.16, 0.035, color);
    this.box(p.x, 0.37 + bob, p.z + 0.37, 0.44, 0.25, 0.04, C.cream);
    this.box(p.x, 0.97 + bob, p.z, 1.02, 0.65, 0.88, color, 0.2);
    this.box(p.x, 1.26 + bob, p.z, 0.72, 0.11, 0.64, C.cream, 0.045);
    this.box(p.x, 0.97 + bob, p.z + 0.43, 0.78, 0.38, 0.14, C.ink, 0.055);
    const lamp = p.energy < 20 ? C.red : held ? C.green : C.blue;
    this.box(p.x, 0.92 + bob, p.z + 0.505, 0.12, 0.035, 0.025, lamp);
    for (const x of [-0.17, 0.17]) {
      this.box(
        p.x + x,
        1.015 + bob,
        p.z + 0.511,
        0.12,
        Math.sin(t * 2 + i) > 0.995 ? 0.035 : 0.15,
        0.025,
        C.white,
        0.01,
      );
      this.box(
        p.x + x * 1.45,
        0.12,
        p.z + Math.sin(t * 15 + x * 10) * Math.min(speed * 0.015, 0.1),
        0.29,
        0.24,
        0.47,
        C.navy,
        0.065,
      );
    }
    for (const side of [-1, 1]) {
      this.box(p.x + side * 0.51, 0.43 + bob, p.z, 0.24, 0.34, 0.32, C.steel, 0.08);
      this.box(
        p.x + side * 0.51,
        0.27 + bob + reach * 0.4,
        p.z + 0.08 + reach,
        0.29,
        0.19,
        0.32,
        held ? color : C.cream,
        0.06,
      );
    }
    for (const side of [-1, 1])
      this.box(p.x + side * 0.48, 0.97 + bob, p.z, 0.17, 0.34, 0.34, C.cream, 0.06);
    if (i === 1) {
      this.box(p.x, 1.38 + bob, p.z, 0.48, 0.12, 0.2, C.navy, 0.04);
      for (const x of [-0.19, 0.19]) {
        this.box(p.x + x, 1.47 + bob, p.z, 0.07, 0.22, 0.07, C.navy);
        this.box(p.x + x, 1.62 + bob, p.z, 0.15, 0.13, 0.15, C.teal, 0.04);
      }
    } else {
      this.box(p.x, 1.4 + bob, p.z, 0.07, 0.23, 0.07, C.navy);
      this.box(p.x, 1.55 + bob, p.z, 0.22, 0.2, 0.22, color, 0.065);
    }
    this.rotateFrom(start, p.x, p.z, Math.atan2(-p.facingX, p.facingZ));
    this.box(p.x + p.facingX * 0.57, 0.045, p.z + p.facingZ * 0.57, 0.26, 0.07, 0.26, color);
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
    if (thrust) {
      for (let j = 1; j <= 3; j++) {
        this.box(
          p.x - (p.vx / speed) * j * 0.32,
          0.14,
          p.z - (p.vz / speed) * j * 0.32,
          0.17,
          0.11,
          0.17,
          C.white,
        );
      }
    }
  }
  private equipment(w: World | null, t: number) {
    const { barriers: BARRIERS, gate: GATE, switchPad: SWITCH } = getArena(w?.arenaId);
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
        this.box(GATE.x + x, 0.5, GATE.z + 0.28, 0.09, 0.85, 0.035, C.navy);
    }
    for (const x of [-GATE.halfX, GATE.halfX]) {
      this.box(GATE.x + x, 0.8, GATE.z, 0.2, 1.6, 0.44, C.navy);
      this.box(GATE.x + x, 1.66, GATE.z, 0.3, 0.18, 0.4, open ? C.green : C.red);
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

  build(w: World | null, t: number, playerIndex: number): RenderScene {
    const id = w?.arenaId ?? 'sector07';
    const arena = getArena(id);
    const visual = ARENA_VISUALS[id];
    const { stations: STATIONS, packer: PACKER, powerPad: POWER_PAD, terminals: TERMINALS } = arena;
    this.box(0, -0.53, 0, 23.1, 0.9, 16.1, visual.frame, 0.18);
    this.box(0, -0.25, 0, 23.2, 0.13, 16.2, visual.accent, 0.04);
    this.box(0, -0.13, 0, 22.8, 0.25, 15.8, visual.deck);
    this.box(0, -0.045, 0, 22, 0.09, 15, visual.floor);
    for (let x = -10; x <= 10; x += 2) this.box(x, 0.005, 0, 0.025, 0.015, 15, visual.seam);
    for (let z = -7; z <= 7; z += 2) this.box(0, 0.006, z, 22, 0.016, 0.025, visual.seam);
    for (let x = -9; x < 10; x += 2)
      for (let z = -6; z < 7; z += 2)
        if ((x + z) % 4 !== 0) this.box(x, 0.009, z, 0.09, 0.012, 0.09, visual.metal);
    const staticGroundEnd = this.boxes.length;
    const flow = w ? flowMultiplier(w) : 1;
    for (const zone of arena.flowZones) {
      const color = flow === 0 ? C.steel : zone.kind === 'belt' ? C.teal : C.violet;
      this.box(zone.x, 0.018, zone.z, zone.halfX * 2, 0.03, zone.halfZ * 2, color);
      for (let i = -2; i <= 2; i++) {
        const shift = (((t * 0.7) % 1) - 0.5) * flow;
        const x = zone.x + (zone.ax ? (i + shift) * zone.halfX * 0.35 : 0);
        const z = zone.z + (zone.az ? (i + shift * Math.sign(zone.az)) * zone.halfZ * 0.35 : 0);
        this.box(x, 0.042, z, zone.ax ? 0.14 : 1.3, 0.035, zone.ax ? 1.3 : 0.14, C.white);
      }
    }
    const platform = w ? movingPlatform(w) : null;
    if (platform) {
      this.box(0, 0.016, platform.z, 9.2, 0.025, 1.65, C.steel);
      for (const z of [-0.74, 0.74]) {
        this.box(0, 0.033, platform.z + z, 9.2, 0.035, 0.09, C.navy);
      }
    }
    if (w?.players.length === 2) {
      const pad = arena.handoffPad;
      const occupied = w.parcels.some((c) => inHandoff(w, c));
      this.box(pad.x, 0.035, pad.z, 2.3, 0.07, 2.3, C.navy, 0.06);
      this.box(pad.x, 0.08, pad.z, 2.05, 0.06, 2.05, occupied ? C.green : C.teal);
      for (const x of [-0.5, 0.5]) this.box(pad.x + x, 0.13, pad.z, 0.26, 0.035, 1.25, C.white);
      this.box(pad.x, 0.13, pad.z, 1.25, 0.035, 0.26, C.white);
    }
    this.groundCount = this.boxes.length;
    if (platform) {
      this.box(platform.x, 0.055, platform.z, 2.7, 0.11, 1.3, C.orange, 0.04);
      this.box(platform.x, 0.12, platform.z, 2.38, 0.045, 1.05, C.navy, 0.03);
      for (let i = -2; i <= 2; i++) {
        this.box(platform.x + i * 0.44, 0.15, platform.z, 0.12, 0.025, 0.9, C.white);
      }
    }
    const staticObjectStart = this.boxes.length;
    this.boxes.push(...perimeterDecor(id));
    for (const x of [-11.1, 11.1]) {
      this.box(x, 0.12, 0, 0.22, 0.24, 15.5, visual.metal);
      for (let z = -7; z < 8; z += 2) {
        this.box(x, 0.27, z, 0.36, 0.36, 0.4, visual.panel);
        this.box(x, 0.49, z, 0.33, 0.1, 0.35, visual.accent);
      }
    }
    for (const z of [-7.65, 7.65]) {
      this.box(0, 0.12, z, 22.4, 0.24, 0.23, visual.metal);
      for (let x = -10; x < 11; x += 2) this.box(x, 0.28, z, 0.65, 0.1, 0.27, visual.accent);
    }
    for (let i = 0; i < TERMINALS.length; i++) {
      const term = TERMINALS[i],
        color = rgb(term.color);
      this.box(term.x, 0.045, term.z, 3.1, 0.09, 3.1, color);
      this.box(term.x, 0.105, term.z, 2.72, 0.1, 2.72, visual.panel);
      this.mark(term.x, 0.18, term.z, i, 2.5);
      for (const x of [-1.55, 1.55]) {
        this.box(term.x + x, 0.48, term.z - 1.25, 0.32, 0.95, 0.37, C.steel);
        this.box(term.x + x, 0.98, term.z - 1.25, 0.44, 0.15, 0.45, color);
      }
      this.box(term.x, 1.15, term.z - 1.25, 3.55, 0.38, 0.45, color, 0.1);
      this.box(term.x, 0.42, term.z - 1.5, 2.8, 0.58, 0.35, C.navy, 0.08);
      for (let n = 0; n < 5; n++)
        this.box(term.x + (n - 2) * 0.42, 0.53, term.z - 1.3, 0.24, 0.12, 0.04, color, 0.012);
      this.mark(term.x, 1.36, term.z - 1.25, i, 2);
    }
    this.box(0, 0.04, 5.9, 20.1, 0.08, 1.9, visual.frame);
    for (let x = -9.75; x < 10; x += 0.75)
      this.box(x, 0.105, 5.9, 0.14, 0.08, 1.76, visual.metal);
    const staticObjectEnd = this.boxes.length;
    const fault = w ? stationFault(w) : null;
    for (const station of [...STATIONS, { ...PACKER, kind: 'packer' as const }]) {
      const offline = fault !== null && fault.kind === station.kind && !fault.powered;
      const color = rgb(station.color);
      const statusColor = offline ? C.red : color;
      const size = station.radius * 2;
      const edge = station.radius - 0.2;
      this.box(station.x, 0.035, station.z, size, 0.07, size, statusColor);
      this.box(station.x, 0.08, station.z, size - 0.35, 0.09, size - 0.35, visual.panel);
      for (const x of [-edge, edge]) {
        this.box(station.x + x, 0.16, station.z, 0.14, 0.1, size - 0.4, color);
        this.box(station.x + x, 0.14, station.z - edge, 0.25, 0.15, 0.25, C.navy);
      }
      const active =
        !offline &&
        w?.parcels.some(
          (c) =>
            nextStation(c, w) === station.kind &&
            c.work < 1 &&
            Math.hypot(c.x - station.x, c.z - station.z) < station.radius,
        );
      for (let n = 0; n < 5; n++) {
        this.box(
          station.x + (n - 2) * 0.46,
          0.145,
          station.z - edge,
          0.3,
          0.065,
          0.12,
          active && Math.sin(t * 8 - n) > 0 ? C.green : statusColor,
        );
      }
      // Low equipment housings and status lamps stay inside the nonblocking pad.
      this.box(station.x, 0.24, station.z - edge, size - 0.8, 0.32, 0.26, C.navy, 0.07);
      for (const x of [-edge + 0.18, edge - 0.18])
        this.box(
          station.x + x,
          0.4,
          station.z - edge,
          0.28,
          0.16,
          0.28,
          active ? C.green : statusColor,
          0.04,
        );
      if (active)
        for (let k = 0; k < 7; k++)
          this.box(
            station.x + (k - 3) * 0.3,
            0.24 + Math.sin(t * 6 + k) * 0.045,
            station.z + Math.sin(t * 2) * 1.05,
            0.22,
            0.055,
            0.07,
            color,
            0.012,
          );
      if (offline) {
        this.box(station.x, 0.9, station.z, 0.32, 0.32, 0.32, C.red, 0.06);
        this.box(station.x, 1.25, station.z, 0.12, 0.24, 0.12, C.white);
      }
      // Distinct floor pictograms: scanner bars and cooling cross.
      this.box(station.x, 0.15, station.z, 1.35, 0.04, 0.16, color);
      if (station.kind === 'volatile') {
        this.box(station.x, 0.15, station.z, 0.16, 0.04, 1.35, color);
      } else if (station.kind === 'packer') {
        this.box(station.x, 0.15, station.z + 0.62, 1.35, 0.04, 0.16, color);
        for (const x of [-0.62, 0.62])
          this.box(station.x + x, 0.15, station.z + 0.31, 0.16, 0.04, 0.78, color);
      } else {
        for (const x of [-0.5, 0, 0.5])
          this.box(station.x + x, 0.15, station.z, 0.11, 0.04, 1, color);
      }
    }
    const powered = w?.players.some(
      (p) => Math.hypot(p.x - POWER_PAD.x, p.z - POWER_PAD.z) <= POWER_PAD.radius,
    );
    this.box(POWER_PAD.x, 0.07, POWER_PAD.z, 1.7, 0.14, 1.7, C.navy, 0.05);
    this.box(POWER_PAD.x, 0.16, POWER_PAD.z, 1.45, 0.1, 1.45, powered ? C.green : C.violet, 0.045);
    for (let k = -1; k <= 1; k++)
      this.box(POWER_PAD.x + k * 0.29, 0.225, POWER_PAD.z, 0.15, 0.04, 0.84, C.white);
    if (w?.players.length === 2) {
      const sync = dualControl(w);
      const pad = arena.controlPad;
      if (pad) {
        const active = controlActive(w);
        this.box(pad.x, 0.1, pad.z, 1.8, 0.2, 1.8, C.navy, 0.08);
        this.box(pad.x, 0.22, pad.z, 1.45, 0.12, 1.45, active ? C.green : C.orange, 0.05);
        this.box(pad.x, 0.32, pad.z, 0.12, 0.12, 1.1, C.white);
        this.box(pad.x, 0.42, pad.z, 0.35, 0.3, 0.35, active ? C.green : C.steel, 0.07);
      }
      if (sync) {
        for (const p of [arena.switchPad, POWER_PAD])
          this.box(p.x, 0.85, p.z, 0.22, 0.35, 0.22, C.green, 0.05);
      }
      if (dispatchWindow(w) > 0)
        for (const terminal of TERMINALS)
          this.box(terminal.x, 1.65, terminal.z - 1.25, 0.28, 0.28, 0.28, C.orange, 0.05);
    }
    this.equipment(w, t);
    for (let x = -9.75; x < 10; x += 0.75)
      this.box(x, 0.13, 6.54 - ((t * 0.9) % 1.5), 0.12, 0.035, 0.24, visual.accent);
    if (w) {
      const player = w.players[playerIndex];
      if (player && player.held < 0) {
        const nearby = findGrabTarget(w, player);
        if (nearby) {
          const r = nearby.kind === 'heavy' ? 0.94 : 0.69;
          for (const dx of [-r, r])
            for (const dz of [-r, r]) {
              this.box(nearby.x + dx, 0.065, nearby.z + dz, 0.22, 0.05, 0.07, C.white);
              this.box(nearby.x + dx, 0.065, nearby.z + dz, 0.07, 0.05, 0.22, C.white);
            }
        }
      }
      const focus = focusPriority(w, playerIndex);
      if (focus) {
        const needed = nextStation(focus, w);
        const target =
          needed === 'packer'
            ? PACKER
            : needed
              ? STATIONS.find((station) => station.kind === needed)
              : TERMINALS[focus.target];
        if (target) {
          for (const dx of [-1.65, 1.65])
            for (const dz of [-1.65, 1.65]) {
              this.box(target.x + dx, 0.24, target.z + dz, 0.35, 0.08, 0.12, C.white);
              this.box(target.x + dx, 0.24, target.z + dz, 0.12, 0.08, 0.35, C.white);
            }
        }
      }
      for (const c of w.parcels) this.parcel(c, t, w);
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
            deadline: 0,
            damage: 0,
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
    return {
      boxes: this.boxes,
      groundCount: this.groundCount,
      staticRanges: [
        { start: 0, end: staticGroundEnd },
        { start: staticObjectStart, end: staticObjectEnd },
      ],
      shadows: this.shadows,
      camera: w
        ? { zoom: 0.94, offsetX: 0, offsetY: -0.015 }
        : { zoom: 1.08, offsetX: 0.25, offsetY: -0.02 },
      light: w?.event === 'blackout' ? Math.PI / 2 : t * 0.14,
    };
  }
}

export function buildScene(w: World | null, t: number, playerIndex = 0): RenderScene {
  return new SceneBuilder().build(w, t, playerIndex);
}
