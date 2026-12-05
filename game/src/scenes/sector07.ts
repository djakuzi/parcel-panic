export const BOUNDS = { x: 11, z: 7.5 };
export const TERMINALS = [
  { x: -8.5, z: -5.2, name: 'SOL / A', color: '#f6a13c' },
  { x: 0, z: -5.2, name: 'ION / B', color: '#39b9cb' },
  { x: 8.5, z: -5.2, name: 'VOID / C', color: '#a684df' },
] as const;

export const PROCESSOR = { x: 0, z: 0, radius: 1.65 };
export const DIVIDERS = [
  { x: -4.5, z: -1.4, halfX: 0.35, halfZ: 1.45 },
  { x: 4.5, z: -1.4, halfX: 0.35, halfZ: 1.45 },
] as const;
