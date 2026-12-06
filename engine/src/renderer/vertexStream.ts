import type { Vertex } from './mesh.js';
import type { Color } from './types.js';

/** Interleaved position/color/alpha stream; no per-frame number[] conversion. */
export class VertexStream {
  private data = new Float32Array(4096);
  private length = 0;
  readonly stride: number;

  constructor(normals = false) {
    this.stride = normals ? 10 : 7;
  }

  get vertices() {
    return this.length / this.stride;
  }

  get capacityBytes() {
    return this.data.byteLength;
  }

  reset() {
    this.length = 0;
  }

  append(p: Vertex, color: Color, alpha = 1, normal?: Vertex) {
    if (this.length + this.stride > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    const i = this.length;
    this.data[i] = p[0];
    this.data[i + 1] = p[1];
    this.data[i + 2] = p[2];
    this.data[i + 3] = color[0];
    this.data[i + 4] = color[1];
    this.data[i + 5] = color[2];
    this.data[i + 6] = alpha;
    if (this.stride === 10) {
      this.data[i + 7] = normal?.[0] ?? 0;
      this.data[i + 8] = normal?.[1] ?? 0;
      this.data[i + 9] = normal?.[2] ?? 0;
    }
    this.length += this.stride;
  }

  view() {
    return this.data.subarray(0, this.length);
  }

  clear() {
    this.data = new Float32Array(4096);
    this.reset();
  }
}
