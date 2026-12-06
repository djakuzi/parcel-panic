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
  bevel?: number,
];
export type ShadowCommand = {
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  opacity: number;
};
export type CameraCommand = { zoom: number; offsetX: number; offsetY: number };
export type StaticRange = { start: number; end: number };
export type RenderScene = {
  boxes: readonly BoxCommand[];
  groundCount: number;
  staticRanges?: readonly StaticRange[];
  shadows?: readonly ShadowCommand[];
  camera?: CameraCommand;
  light?: number;
  background?: Color;
};

export type RendererMetrics = {
  cacheHits: number;
  cacheMisses: number;
  vertices: number;
  drawCalls: number;
  uploadBytes: number;
  bufferBytes: number;
  staticVertices: number;
  staticUploadBytes: number;
  culledVertices: number;
  culledBoxes: number;
  shapeHits: number;
  shapeMisses: number;
  shapeCount: number;
  gpuSupported: boolean;
  gpuMs: number | null;
  gpuSamples: number;
  gpuPending: number;
};
