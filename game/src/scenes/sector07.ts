export const BOUNDS = { x: 11, z: 7.5 };
export const TERMINALS = [
  { x: -8.5, z: -5.2, name: 'SOL / A', color: '#ed9a35' },
  { x: 0, z: -5.2, name: 'ION / B', color: '#20b7ba' },
  { x: 8.5, z: -5.2, name: 'VOID / C', color: '#9575e6' },
] as const;
export const STATIONS = [
  { x: -6, z: 0.7, radius: 1.65, kind: 'magnet', color: '#9677df', name: 'Сканер' },
  { x: 6, z: 0.7, radius: 1.65, kind: 'volatile', color: '#5bc8ed', name: 'Охладитель' },
] as const;

// Central shortcut with open side routes. The switch is reachable without entering the gate.
export const GATE = { x: 0, z: -2.8, halfX: 1.45, halfZ: 0.27 } as const;
export const BARRIERS = [
  { x: -2.6, z: -2.8, halfX: 1.15, halfZ: 0.38 },
  { x: 2.6, z: -2.8, halfX: 1.15, halfZ: 0.38 },
] as const;
export const SWITCH = { x: -4.5, z: -0.8, radius: 0.9 } as const;

export const PACKER = { x: 0, z: 1.9, radius: 1.35, color: '#e8a64b', name: 'Упаковщик' } as const;
export const POWER_PAD = { x: 4.1, z: -0.95, radius: 0.9 } as const;
