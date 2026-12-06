type TimerExtension = {
  TIME_ELAPSED_EXT: number;
  QUERY_RESULT_EXT: number;
  QUERY_RESULT_AVAILABLE_EXT: number;
  GPU_DISJOINT_EXT: number;
  createQueryEXT(): object | null;
  deleteQueryEXT(query: object): void;
  beginQueryEXT(target: number, query: object): void;
  endQueryEXT(target: number): void;
  getQueryObjectEXT(query: object, parameter: number): unknown;
};

/** Optional asynchronous WebGL1 timing. Never wait for a query or grow its queue. */
export class GpuTimer {
  private ext: TimerExtension | null;
  private pending: object[] = [];
  private active: object | null = null;
  private frame = 0;
  private ms: number | null = null;
  private samples = 0;

  constructor(private gl: WebGLRenderingContext) {
    this.ext = gl.getExtension('EXT_disjoint_timer_query') as TimerExtension | null;
  }

  begin() {
    const ext = this.ext;
    if (!ext) return;
    if (this.gl.isContextLost()) {
      this.reset();
      return;
    }
    if (this.gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      this.reset();
      return;
    }
    while (this.pending.length) {
      const query = this.pending[0];
      if (!ext.getQueryObjectEXT(query, ext.QUERY_RESULT_AVAILABLE_EXT)) break;
      const ns = ext.getQueryObjectEXT(query, ext.QUERY_RESULT_EXT);
      ext.deleteQueryEXT(query);
      this.pending.shift();
      if (typeof ns === 'number' && Number.isFinite(ns) && ns >= 0) {
        this.ms = ns / 1e6;
        this.samples++;
      }
    }
    if (this.frame++ % 15 !== 0 || this.pending.length >= 4 || this.active) return;
    this.active = ext.createQueryEXT();
    if (this.active) ext.beginQueryEXT(ext.TIME_ELAPSED_EXT, this.active);
  }

  end() {
    if (!this.ext || !this.active) return;
    this.ext.endQueryEXT(this.ext.TIME_ELAPSED_EXT);
    this.pending.push(this.active);
    this.active = null;
  }

  metrics() {
    return {
      gpuSupported: this.ext !== null,
      gpuMs: this.ms,
      gpuSamples: this.samples,
      gpuPending: this.pending.length,
    };
  }

  reset() {
    this.end();
    for (const query of this.pending) this.ext?.deleteQueryEXT(query);
    this.pending = [];
    this.frame = 0;
    this.ms = null;
    this.samples = 0;
  }
}
