import type { BoxCommand, Color, ShadowCommand } from './types.js';

export type Vertex = [number, number, number];
export type Face = { points: Vertex[]; color: Color };
export type GeometryFace = { points: Vertex[]; normal: Vertex };
const sub = (a: Vertex, b: Vertex): Vertex => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vertex, b: Vertex): Vertex => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vertex, b: Vertex) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export const sunlight = (light: number): Vertex => [
  -0.42 + Math.sin(light) * 0.06,
  0.84,
  -0.32,
];

export function shadeFace(normal: Vertex, color: Color, sun: Vertex, out: Color): Color {
  const diffuse = Math.max(0, dot(normal, sun));
  const sky = 0.59 + 0.22 * Math.max(0, normal[1]) + 0.08 * Math.max(0, -normal[1]);
  const shade = sky + 0.4 * diffuse;
  out[0] = clamp(color[0] * shade + diffuse * 0.025);
  out[1] = clamp(color[1] * shade + diffuse * 0.018);
  out[2] = clamp(color[2] * shade + 0.018);
  return out;
}

/** A box or a chamfered solid. All normals point away from the center. */
export function meshGeometry(command: BoxCommand): GeometryFace[] {
  const [x, y, z, width, height, depth, , yaw = 0, bevel = 0] = command;
  const X = width / 2,
    Y = height / 2,
    Z = depth / 2;
  const r = Math.max(0, Math.min(bevel, X * 0.45, Y * 0.45, Z * 0.45));
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const transform = (p: Vertex): Vertex => [
    p[0] * c - p[2] * s + x,
    p[1] + y,
    p[0] * s + p[2] * c + z,
  ];
  const faces: GeometryFace[] = [];
  const face = (local: Vertex[]) => {
    const points = local.map(transform);
    let n = cross(sub(points[1], points[0]), sub(points[2], points[0]));
    const length = Math.hypot(...n);
    if (length < 1e-10) return;
    n = n.map((v) => v / length) as Vertex;
    const centroid = points.reduce(
      (a, p) =>
        [
          a[0] + p[0] / points.length,
          a[1] + p[1] / points.length,
          a[2] + p[2] / points.length,
        ] as Vertex,
      [0, 0, 0] as Vertex,
    );
    if (dot(n, sub(centroid, [x, y, z])) < 0) {
      points.reverse();
      n = n.map((v) => -v) as Vertex;
    }
    faces.push({ points, normal: n });
  };
  const ring = (a: number, b: number, h: number, cut: number): Vertex[] =>
    cut > 0
      ? [
          [-a + cut, h, -b],
          [a - cut, h, -b],
          [a, h, -b + cut],
          [a, h, b - cut],
          [a - cut, h, b],
          [-a + cut, h, b],
          [-a, h, b - cut],
          [-a, h, -b + cut],
        ]
      : [
          [-a, h, -b],
          [a, h, -b],
          [a, h, b],
          [-a, h, b],
        ];
  const rings =
    r > 0
      ? [
          ring(X - r * 0.72, Z - r * 0.72, -Y, r * 0.28),
          ring(X, Z, -Y + r, r),
          ring(X, Z, Y - r, r),
          ring(X - r * 0.72, Z - r * 0.72, Y, r * 0.28),
        ]
      : [ring(X, Z, -Y, 0), ring(X, Z, Y, 0)];
  face(rings[0]);
  face(rings[rings.length - 1]);
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j],
      b = rings[j + 1];
    for (let i = 0; i < a.length; i++) {
      const next = (i + 1) % a.length;
      face([a[i], a[next], b[next], b[i]]);
    }
  }
  return faces;
}

/** Shaded mesh, shared with the reference and software rendering paths. */
export function meshBox(command: BoxCommand, light = 0): Face[] {
  const sun = sunlight(light);
  return meshGeometry(command).map((face) => ({
    points: face.points,
    color: shadeFace(face.normal, command[6], sun, [0, 0, 0]),
  }));
}

/** Soft elliptical shadow mesh, independent of game state and rendering backend. */
export function shadowMesh(shadow: ShadowCommand): { point: Vertex; alpha: number }[][] {
  const { x, z, radiusX, radiusZ, opacity } = shadow;
  const rings = [0, 0.45, 0.78, 1],
    alpha = [opacity, opacity * 0.88, opacity * 0.36, 0];
  const point = (r: number, i: number) => ({
    point: [
      x + Math.cos((i * Math.PI) / 8) * radiusX * r,
      0.018,
      z + Math.sin((i * Math.PI) / 8) * radiusZ * r,
    ] as Vertex,
    alpha: alpha[rings.indexOf(r)],
  });
  const result: { point: Vertex; alpha: number }[][] = [];
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < 16; i++) {
      const a = point(rings[j], i),
        b = point(rings[j], i + 1),
        c = point(rings[j + 1], i + 1),
        d = point(rings[j + 1], i);
      if (j > 0) result.push([a, b, c]);
      result.push([a, c, d]);
    }
  return result;
}
