import { meshGeometry, type GeometryFace } from './mesh.js';
import type { BoxCommand } from './types.js';

/** Retain only the current and previous frame, including across command reordering. */
export class GeometryCache {
  private current = new Map<string, GeometryFace[]>();
  private previous = new Map<string, GeometryFace[]>();
  hits = 0;
  misses = 0;

  begin() {
    const old = this.previous;
    this.previous = this.current;
    this.current = old;
    this.current.clear();
    this.hits = 0;
    this.misses = 0;
  }

  get(command: BoxCommand): readonly GeometryFace[] {
    const [x, y, z, width, height, depth, , yaw = 0, bevel = 0] = command;
    const key = `${x},${y},${z},${width},${height},${depth},${yaw},${bevel}`;
    let faces = this.current.get(key) ?? this.previous.get(key);
    if (faces) {
      this.hits++;
    } else {
      this.misses++;
      faces = meshGeometry(command);
    }
    this.current.set(key, faces);
    return faces;
  }

  clear() {
    this.current.clear();
    this.previous.clear();
    this.hits = 0;
    this.misses = 0;
  }
}
