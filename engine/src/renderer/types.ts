export type Color = [number, number, number];
export type BoxCommand = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: Color,
  yaw?: number,
];
export type RenderScene = {
  boxes: readonly BoxCommand[];
  groundCount: number;
};
