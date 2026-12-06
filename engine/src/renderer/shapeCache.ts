import { meshGeometry, type GeometryFace } from './mesh.js';
import type { BoxCommand } from './types.js';

/** Local-space templates, bounded independently of the number of rendered frames. */
export class ShapeCache {
  private shapes = new Map<string, GeometryFace[]>();
  hits = 0;
  misses = 0;

  get size() {
    return this.shapes.size;
  }

  begin() {
    this.hits = 0;
    this.misses = 0;
  }

  get(box: BoxCommand): readonly GeometryFace[] {
    const [, , , w, h, d, color, , bevel = 0] = box;
    const key = `${w},${h},${d},${bevel}`;
    const found = this.shapes.get(key);
    if (found) {
      this.hits++;
      return found;
    }
    this.misses++;
    const faces = meshGeometry([0, 0, 0, w, h, d, color, 0, bevel]);
    if (this.shapes.size >= 128) {
      const oldest = this.shapes.keys().next().value;
      if (oldest !== undefined) this.shapes.delete(oldest);
    }
    this.shapes.set(key, faces);
    return faces;
  }

  clear() {
    this.shapes.clear();
    this.begin();
  }
}
