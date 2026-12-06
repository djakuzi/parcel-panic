import {
  BARRIERS,
  BOUNDS,
  GATE,
  PACKER,
  POWER_PAD,
  STATIONS,
  SWITCH,
  TERMINALS,
} from './sector07.js';
import type { StationKind } from '../config/game.js';

export const ARENA_IDS = ['sector07', 'factory', 'reactor'] as const;
export type ArenaId = (typeof ARENA_IDS)[number];

type Point = { x: number; z: number };
type Wall = Point & { halfX: number; halfZ: number };
type Pad = Point & { radius: number };
type Station = Pad & { color: string; name: string };
type FlowZone = Wall & { ax: number; az: number; kind: 'belt' | 'gravity' };

export type Arena = {
  name: string;
  bounds: Point;
  terminals: readonly (Point & { name: string; color: string })[];
  stations: readonly [Station & { kind: 'magnet' }, Station & { kind: 'volatile' }];
  gate: Wall;
  barriers: readonly Wall[];
  switchPad: Pad;
  packer: Station;
  powerPad: Pad;
  handoffPad: Pad;
  controlPad?: Pad;
  starts: readonly [Point, Point];
  flowZones: readonly FlowZone[];
  platform?: Wall & { travel: number; period: number };
  faultCycle?: {
    stations: readonly [StationKind, ...StationKind[]];
    start: number;
    period: number;
    duration: number;
  };
  floor: string;
  seam: string;
};

const sector07: Arena = {
  name: 'Sunny Warehouse',
  bounds: BOUNDS,
  terminals: TERMINALS,
  stations: STATIONS,
  gate: GATE,
  barriers: BARRIERS,
  switchPad: SWITCH,
  packer: PACKER,
  powerPad: POWER_PAD,
  handoffPad: { x: 0, z: -0.4, radius: 1.15 },
  starts: [
    { x: -1.8, z: 2 },
    { x: 1.8, z: 2 },
  ],
  flowZones: [],
  floor: '#f5e6c6',
  seam: '#d9c69f',
};

const arenas: Readonly<Record<ArenaId, Arena>> = {
  sector07,
  factory: {
    ...sector07,
    name: 'Conveyor Factory',
    terminals: [TERMINALS[0], { ...TERMINALS[1], x: 2 }, TERMINALS[2]],
    stations: [
      { ...STATIONS[0], z: 2.2 },
      { ...STATIONS[1], z: -0.7 },
    ],
    gate: { ...GATE, x: -2.7 },
    barriers: [
      { ...BARRIERS[0], x: -5.3 },
      { ...BARRIERS[1], x: 0 },
    ],
    switchPad: { ...SWITCH, x: 3.3, z: -0.4 },
    packer: { ...PACKER, z: 3 },
    powerPad: { ...POWER_PAD, x: 7.8, z: 2.7 },
    handoffPad: { x: 1.7, z: -1.15, radius: 1.15 },
    controlPad: { x: -8.5, z: 3.7, radius: 0.9 },
    starts: [
      { x: -3.2, z: 3.2 },
      { x: 3.2, z: 3.2 },
    ],
    flowZones: [{ x: 0, z: 0.6, halfX: 3.6, halfZ: 0.85, ax: 5, az: 0, kind: 'belt' }],
    platform: { x: 0, z: 4.2, halfX: 1.35, halfZ: 0.65, travel: 3.2, period: 8 },
    faultCycle: { stations: ['packer'], start: 32, period: 32, duration: 6 },
    floor: '#dce9ec',
    seam: '#b5cbd0',
  },
  reactor: {
    ...sector07,
    name: 'Reactor Complex',
    terminals: [{ ...TERMINALS[0], x: -7.5 }, TERMINALS[1], { ...TERMINALS[2], x: 7.5 }],
    stations: [
      { ...STATIONS[0], z: -0.8 },
      { ...STATIONS[1], z: 2.2 },
    ],
    gate: { ...GATE, z: -2.1 },
    barriers: [
      { ...BARRIERS[0], z: -2.1 },
      { ...BARRIERS[1], z: -2.1 },
      { x: -7.4, z: 2.4, halfX: 1.3, halfZ: 0.35 },
    ],
    switchPad: { ...SWITCH, z: 1.5 },
    packer: { ...PACKER, z: 3.1 },
    powerPad: { ...POWER_PAD, x: -2.7, z: 0.3 },
    handoffPad: { x: 0, z: 0.7, radius: 1.15 },
    controlPad: { x: 8.5, z: 4, radius: 0.9 },
    starts: [
      { x: -2.8, z: 3.4 },
      { x: 2.8, z: 3.4 },
    ],
    flowZones: [
      { x: -4.1, z: 0.1, halfX: 1.1, halfZ: 1.7, ax: 0, az: 4, kind: 'gravity' },
      { x: 4, z: 0.1, halfX: 1.1, halfZ: 1.7, ax: 0, az: -4, kind: 'gravity' },
    ],
    faultCycle: { stations: ['magnet', 'volatile'], start: 24, period: 28, duration: 7 },
    floor: '#e9e3f5',
    seam: '#cdc2e3',
  },
};

export function getArena(id: ArenaId = 'sector07'): Arena {
  return arenas[id];
}
