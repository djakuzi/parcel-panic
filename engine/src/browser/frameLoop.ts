export class FrameLoop {
  private last = performance.now();
  private request = 0;
  private running = false;
  private readonly frame = (now: number) => {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.update(now, dt);
    if (this.running) this.request = requestAnimationFrame(this.frame);
  };

  constructor(private readonly update: (now: number, dt: number) => void) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.request = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.request);
  }
}
