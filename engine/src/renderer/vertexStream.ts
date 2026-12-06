import type { Vertex } from './mesh.js';
import type { Color } from './types.js';

/** Interleaved position/color/alpha stream; no per-frame number[] conversion. */
export class VertexStream {
  private data = new Float32Array(4096);
  private length = 0;

  get vertices() {
    return this.length / 7;
  }

  get capacityBytes() {
    return this.data.byteLength;
  }

  reset() {
    this.length = 0;
  }

  append(p: Vertex, color: Color, alpha = 1) {
    if (this.length + 7 > this.data.length) {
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
    this.length += 7;
  }

  view() {
    return this.data.subarray(0, this.length);
  }

  clear() {
    this.data = new Float32Array(4096);
    this.reset();
  }
}
