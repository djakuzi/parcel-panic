import type { FrameSample } from './frameStats.js';

const LEVELS = [1, 0.85, 0.7, 0.6] as const;

/** Adjust the framebuffer only; simulation and CSS viewport remain unchanged. */
export class AdaptiveResolution {
  private level = 0;
  private slow = 0;
  private fast = 0;

  get scale() {
    return LEVELS[this.level];
  }

  reset() {
    this.level = 0;
    this.slow = 0;
    this.fast = 0;
  }

  observe(sample: FrameSample): boolean {
    const before = this.level;
    if (sample.fps < 48 || sample.frameP95 > 28) {
      this.slow++;
      this.fast = 0;
      if (this.slow >= 2) {
        this.level = Math.min(LEVELS.length - 1, this.level + 1);
        this.slow = 0;
      }
    } else if (sample.fps >= 58 && sample.frameP95 <= 20) {
      this.fast++;
      this.slow = 0;
      if (this.fast >= 5) {
        this.level = Math.max(0, this.level - 1);
        this.fast = 0;
      }
    } else {
      this.slow = 0;
      this.fast = 0;
    }
    return before !== this.level;
  }
}
