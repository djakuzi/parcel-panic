import type { GeometryCache } from './geometryCache.js';
import type { ShapeCache } from './shapeCache.js';
import { shadowMesh, type Vertex } from './mesh.js';
import type { BoxCommand, CameraCommand, ShadowCommand, StaticRange } from './types.js';
import type { VertexStream } from './vertexStream.js';

// Cross product of the two screen projection axes. Positive means front-facing.
export function frontFacing(n: Vertex): boolean {
  return 0.3825 * n[0] + 0.6636 * n[1] + 0.645 * n[2] >= -1e-8;
}

/** Conservative orthographic AABB test. Static geometry is clipped by WebGL instead. */
export function outside(box: BoxCommand, camera: CameraCommand, scale: number, aspect: number) {
  const [x, y, z, w, h, d, , yaw = 0] = box;
  const c = Math.abs(Math.cos(yaw));
  const s = Math.abs(Math.sin(yaw));
  const rx = (w * c + d * s) / 2;
  const rz = (w * s + d * c) / 2;
  const sx = ((0.86 * x - 0.51 * z) * scale) / aspect + camera.offsetX;
  const sy = (-0.34 * x - 0.57 * z + 0.75 * y + 0.7) * scale + camera.offsetY;
  const ex = ((0.86 * rx + 0.51 * rz) * scale) / aspect;
  const ey = (0.34 * rx + 0.57 * rz + 0.75 * h * 0.5) * scale;
  return Math.abs(sx) > 1.001 + ex || Math.abs(sy) > 1.001 + ey;
}

export function appendBox(stream: VertexStream, cache: GeometryCache, box: BoxCommand): number {
  let culled = 0;
  for (const face of cache.get(box)) {
    if (!frontFacing(face.normal)) {
      culled += (face.points.length - 2) * 3;
      continue;
    }
    for (let i = 1; i < face.points.length - 1; i++) {
      stream.append(face.points[0], box[6], 1, face.normal);
      stream.append(face.points[i], box[6], 1, face.normal);
      stream.append(face.points[i + 1], box[6], 1, face.normal);
    }
  }
  return culled;
}

/** Rotate a local template directly into the stream without building a world-space mesh. */
export function appendDynamic(stream: VertexStream, cache: ShapeCache, box: BoxCommand): number {
  const [x, y, z, , , , color, yaw = 0] = box;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const point: Vertex = [0, 0, 0];
  const normal: Vertex = [0, 0, 0];
  let culled = 0;
  const append = (p: Vertex) => {
    point[0] = p[0] * c - p[2] * s + x;
    point[1] = p[1] + y;
    point[2] = p[0] * s + p[2] * c + z;
    stream.append(point, color, 1, normal);
  };
  for (const face of cache.get(box)) {
    const n = face.normal;
    normal[0] = n[0] * c - n[2] * s;
    normal[1] = n[1];
    normal[2] = n[0] * s + n[2] * c;
    if (!frontFacing(normal)) {
      culled += (face.points.length - 2) * 3;
      continue;
    }
    for (let i = 1; i < face.points.length - 1; i++) {
      append(face.points[0]);
      append(face.points[i]);
      append(face.points[i + 1]);
    }
  }
  return culled;
}

const shadowTemplate = shadowMesh({ x: 0, z: 0, radiusX: 1, radiusZ: 1, opacity: 1 }).flat();
const shadowColor: [number, number, number] = [0.18, 0.24, 0.3];

export function appendShadow(stream: VertexStream, shadow: ShadowCommand) {
  const point: Vertex = [0, 0.018, 0];
  for (const v of shadowTemplate) {
    point[0] = shadow.x + v.point[0] * shadow.radiusX;
    point[2] = shadow.z + v.point[2] * shadow.radiusZ;
    stream.append(point, shadowColor, v.alpha * shadow.opacity);
  }
}

/** Reject malformed, overlapping or cross-pass hints rather than change draw order. */
export function validRanges(
  ranges: readonly StaticRange[],
  ground: number,
  total: number,
): readonly StaticRange[] {
  let end = 0;
  for (const r of ranges) {
    if (
      !Number.isInteger(r.start) ||
      !Number.isInteger(r.end) ||
      r.start < end ||
      r.start >= r.end ||
      r.end > total ||
      (r.start < ground && r.end > ground)
    )
      return [];
    end = r.end;
  }
  return ranges.length <= 2 ? ranges : [];
}
