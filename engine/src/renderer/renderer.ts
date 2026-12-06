import { shadeFace, sunlight, type Face, type Vertex } from './mesh.js';
import { appendBox, appendDynamic, appendShadow, outside, validRanges } from './packing.js';
import { ShapeCache } from './shapeCache.js';
import { GpuTimer } from './gpuTimer.js';
import { GeometryCache } from './geometryCache.js';
import { VertexStream } from './vertexStream.js';
import type { CameraCommand, Color, RenderScene, RendererMetrics, ShadowCommand } from './types.js';

type StaticBatch = {
  buffer: WebGLBuffer;
  key: string;
  vertices: number;
  culled: number;
  bytes: number;
};
type DrawBatch = { buffer: WebGLBuffer; start: number; count: number; shadow: boolean };

const cameraDefault: CameraCommand = { zoom: 1, offsetX: 0, offsetY: 0 };
const depth = (v: Vertex) => 0.38 * v[0] + 0.64 * v[2] + 0.66 * v[1];
const colorCss = (c: Color) => 'rgb(' + c.map((v) => Math.round(v * 255)).join(',') + ')';

export class Renderer {
  private gl: WebGLRenderingContext | null = null;
  private timer: GpuTimer | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private program!: WebGLProgram;
  private buffer!: WebGLBuffer;
  private pos = 0;
  private col = 0;
  private aspect!: WebGLUniformLocation;
  private scale!: WebGLUniformLocation;
  private offset!: WebGLUniformLocation;
  private sunUniform!: WebGLUniformLocation;
  private normal = 0;
  private staticBatches: StaticBatch[] = [];
  private staticStream = new VertexStream(true);
  private camera = { ...cameraDefault };
  private last = 0;
  private geometry = new GeometryCache();
  private shapes = new ShapeCache();
  private stream = new VertexStream(true);
  private gpuCapacity = 0;
  private motion = matchMedia('(prefers-reduced-motion: reduce)');
  private lastMetrics: RendererMetrics = {
    cacheHits: 0,
    cacheMisses: 0,
    vertices: 0,
    drawCalls: 0,
    uploadBytes: 0,
    bufferBytes: 0,
    staticVertices: 0,
    staticUploadBytes: 0,
    culledVertices: 0,
    culledBoxes: 0,
    shapeHits: 0,
    shapeMisses: 0,
    shapeCount: 0,
    gpuSupported: false,
    gpuMs: null,
    gpuSamples: 0,
    gpuPending: 0,
  };

  metrics(): RendererMetrics {
    return { ...this.lastMetrics };
  }

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) {
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) throw Error('Графический контекст недоступен.');
      canvas.dataset.renderer = 'canvas2d';
      return;
    }
    this.gl = gl;
    this.timer = new GpuTimer(gl);
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw Error(message || 'Shader');
      }
      return s;
    };
    const vs = shader(
      gl.VERTEX_SHADER,
      `attribute vec3 aPos;
attribute vec4 aColor;
attribute vec3 aNormal;
uniform float uAspect;
uniform float uScale;
uniform vec2 uOffset;
uniform vec3 uSun;
varying vec4 vColor;
void main(){
  float sx=.86*aPos.x-.51*aPos.z;
  float sy=-.34*aPos.x-.57*aPos.z+.75*aPos.y;
  float depth=.38*aPos.x+.64*aPos.z+.66*aPos.y;
  gl_Position=vec4(sx*uScale/uAspect+uOffset.x,(sy+.7)*uScale+uOffset.y,-depth*.025,1.);
  if(dot(aNormal,aNormal)>.5){
    float diffuse=max(0.,dot(aNormal,uSun));
    float sky=.59+.22*max(0.,aNormal.y)+.08*max(0.,-aNormal.y);
    float shade=sky+.4*diffuse;
    vec3 lit=clamp(aColor.rgb*shade+vec3(diffuse*.025,diffuse*.018,.018),0.,1.);
    vColor=vec4(lit,aColor.a);
  }else{
    vColor=aColor;
  }
}`,
    );
    const fs = shader(
      gl.FRAGMENT_SHADER,
      `precision mediump float;varying vec4 vColor;void main(){gl_FragColor=vColor;}`,
    );
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      throw Error('WebGL link failed');
    }
    this.program = program;
    this.buffer = gl.createBuffer()!;
    this.pos = gl.getAttribLocation(program, 'aPos');
    this.col = gl.getAttribLocation(program, 'aColor');
    this.aspect = gl.getUniformLocation(program, 'uAspect')!;
    this.scale = gl.getUniformLocation(program, 'uScale')!;
    this.offset = gl.getUniformLocation(program, 'uOffset')!;
    this.sunUniform = gl.getUniformLocation(program, 'uSun')!;
    this.normal = gl.getAttribLocation(program, 'aNormal');
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0.78, 0.88, 0.91, 1);
    canvas.dataset.renderer = 'webgl';
  }
  private updateCamera(target: CameraCommand) {
    const now = performance.now(),
      dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1;
    this.last = now;
    const blend = this.motion.matches ? 1 : 1 - Math.exp(-dt * 7);
    for (const key of ['zoom', 'offsetX', 'offsetY'] as const)
      this.camera[key] += (target[key] - this.camera[key]) * blend;
  }
  draw(scene: RenderScene, quality: number, resolutionScale = 1) {
    const gl = this.gl;
    const dpr = Math.min(devicePixelRatio, quality) * resolutionScale;
    const W = Math.max(1, Math.floor(this.canvas.clientWidth * dpr)),
      H = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.updateCamera(scene.camera ?? cameraDefault);
    const k = Math.min(0.082, W / H / 17.5) * this.camera.zoom;
    const sun = sunlight(scene.light ?? 0);
    const shadows = scene.shadows ?? [];
    this.geometry.begin();
    this.shapes.begin();
    if (!gl) {
      const ground: Face[] = [],
        objects: Face[] = [];
      scene.boxes.forEach((box, i) => {
        const target = i < scene.groundCount ? ground : objects;
        for (const face of this.geometry.get(box))
          target.push({
            points: face.points,
            color: shadeFace(face.normal, box[6], sun, [0, 0, 0]),
          });
      });
      this.drawSoftware(W, H, k, ground, objects, shadows, scene.background);
      this.lastMetrics = {
        cacheHits: this.geometry.hits,
        cacheMisses: this.geometry.misses,
        vertices: 0,
        drawCalls: 0,
        uploadBytes: 0,
        bufferBytes: 0,
        staticVertices: 0,
        staticUploadBytes: 0,
        culledVertices: 0,
        culledBoxes: 0,
        shapeHits: 0,
        shapeMisses: 0,
        shapeCount: 0,
        gpuSupported: false,
        gpuMs: null,
        gpuSamples: 0,
        gpuPending: 0,
      };
      return;
    }
    const stream = this.stream;
    stream.reset();
    const groundCount = Math.max(0, Math.min(scene.groundCount, scene.boxes.length));
    const ranges = validRanges(scene.staticRanges ?? [], groundCount, scene.boxes.length);
    const batches: DrawBatch[] = [];
    let staticVertices = 0;
    let staticUploadBytes = 0;
    let culledVertices = 0;
    let culledBoxes = 0;
    while (this.staticBatches.length > ranges.length) {
      gl.deleteBuffer(this.staticBatches.pop()!.buffer);
    }
    const append = (from: number, to: number) => {
      const start = stream.vertices;
      for (let j = from; j < to; j++) {
        const box = scene.boxes[j];
        if (outside(box, this.camera, k, W / H)) {
          culledBoxes++;
          continue;
        }
        culledVertices += appendDynamic(stream, this.shapes, box);
      }
      if (stream.vertices > start) {
        batches.push({
          buffer: this.buffer,
          start,
          count: stream.vertices - start,
          shadow: false,
        });
      }
    };
    const appendStatic = (index: number) => {
      const range = ranges[index];
      const boxes = scene.boxes.slice(range.start, range.end);
      // Include material and transform values, not camera or light.
      const key = JSON.stringify(boxes);
      let batch = this.staticBatches[index];
      if (!batch) {
        batch = { buffer: gl.createBuffer()!, key: '', vertices: 0, culled: 0, bytes: 0 };
        this.staticBatches[index] = batch;
      }
      if (batch.key !== key) {
        this.staticStream.reset();
        batch.culled = 0;
        for (const box of boxes) {
          batch.culled += appendBox(this.staticStream, this.geometry, box);
        }
        const data = this.staticStream.view();
        gl.bindBuffer(gl.ARRAY_BUFFER, batch.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        batch.key = key;
        batch.vertices = this.staticStream.vertices;
        batch.bytes = data.byteLength;
        staticUploadBytes += batch.bytes;
      }
      staticVertices += batch.vertices;
      culledVertices += batch.culled;
      if (batch.vertices) {
        batches.push({ buffer: batch.buffer, start: 0, count: batch.vertices, shadow: false });
      }
    };
    const pass = (from: number, to: number) => {
      let cursor = from;
      ranges.forEach((r, index) => {
        if (r.start < from || r.end > to) return;
        append(cursor, r.start);
        appendStatic(index);
        cursor = r.end;
      });
      append(cursor, to);
    };
    pass(0, groundCount);
    const shadowStart = stream.vertices;
    for (const shadow of shadows) appendShadow(stream, shadow);
    if (stream.vertices > shadowStart) {
      batches.push({
        buffer: this.buffer,
        start: shadowStart,
        count: stream.vertices - shadowStart,
        shadow: true,
      });
    }
    pass(groundCount, scene.boxes.length);
    const data = stream.view();
    this.timer?.begin();
    gl.viewport(0, 0, W, H);
    const background = scene.background ?? [0.78, 0.88, 0.91];
    gl.clearColor(background[0], background[1], background[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    if (this.gpuCapacity !== stream.capacityBytes) {
      this.gpuCapacity = stream.capacityBytes;
      gl.bufferData(gl.ARRAY_BUFFER, this.gpuCapacity, gl.DYNAMIC_DRAW);
    }
    if (data.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.enableVertexAttribArray(this.pos);
    gl.enableVertexAttribArray(this.col);
    gl.enableVertexAttribArray(this.normal);
    gl.uniform1f(this.aspect, W / H);
    gl.uniform1f(this.scale, k);
    gl.uniform2f(this.offset, this.camera.offsetX, this.camera.offsetY);
    gl.uniform3f(this.sunUniform, sun[0], sun[1], sun[2]);
    let bound: WebGLBuffer | null = null;
    let blending = false;
    for (const batch of batches) {
      if (bound !== batch.buffer) {
        bound = batch.buffer;
        gl.bindBuffer(gl.ARRAY_BUFFER, bound);
        gl.vertexAttribPointer(this.pos, 3, gl.FLOAT, false, 40, 0);
        gl.vertexAttribPointer(this.col, 4, gl.FLOAT, false, 40, 12);
        gl.vertexAttribPointer(this.normal, 3, gl.FLOAT, false, 40, 28);
      }
      if (batch.shadow !== blending) {
        blending = batch.shadow;
        if (blending) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        } else {
          gl.depthMask(true);
          gl.disable(gl.BLEND);
        }
      }
      gl.drawArrays(gl.TRIANGLES, batch.start, batch.count);
    }
    if (blending) {
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    this.timer?.end();
    this.lastMetrics = {
      cacheHits: this.geometry.hits,
      cacheMisses: this.geometry.misses,
      vertices: stream.vertices + staticVertices,
      drawCalls: batches.length,
      uploadBytes: data.byteLength + staticUploadBytes,
      bufferBytes: this.gpuCapacity + this.staticBatches.reduce((n, b) => n + b.bytes, 0),
      staticVertices,
      staticUploadBytes,
      culledVertices,
      culledBoxes,
      shapeHits: this.shapes.hits,
      shapeMisses: this.shapes.misses,
      shapeCount: this.shapes.size,
      gpuSupported: false,
      gpuMs: null,
      gpuSamples: 0,
      gpuPending: 0,
      ...this.timer?.metrics(),
    };
  }
  private drawSoftware(
    W: number,
    H: number,
    k: number,
    ground: Face[],
    objects: Face[],
    shadows: readonly ShadowCommand[],
    background?: Color,
  ) {
    const ctx = this.ctx!;
    const project = (v: Vertex): [number, number] => [
      W / 2 + ((0.86 * v[0] - 0.51 * v[2]) * k * H + this.camera.offsetX * W) / 2,
      H / 2 -
        (((-0.34 * v[0] - 0.57 * v[2] + 0.75 * v[1] + 0.7) * k + this.camera.offsetY) * H) / 2,
    ];
    if (background) {
      ctx.fillStyle = colorCss(background);
    } else {
      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, '#def0f5');
      gradient.addColorStop(1, '#b4d4df');
      ctx.fillStyle = gradient;
    }
    ctx.fillRect(0, 0, W, H);
    const paint = (f: Face) => {
      const p = f.points.map(project);
      // Outward normals and projected winding: reject backfaces.
      const winding =
        (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
      if (winding >= 0) return;
      ctx.beginPath();
      p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = colorCss(f.color);
      ctx.fill();
    };
    for (const f of ground) paint(f);
    for (const s of shadows) {
      const [x, y] = project([s.x, 0.018, s.z]);
      const [xx, xy] = project([s.x + s.radiusX, 0.018, s.z]),
        [zx, zy] = project([s.x, 0.018, s.z + s.radiusZ]);
      ctx.save();
      ctx.transform(xx - x, xy - y, zx - x, zy - y, x, y);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(46,61,77,' + s.opacity + ')');
      g.addColorStop(0.55, 'rgba(46,61,77,' + s.opacity * 0.7 + ')');
      g.addColorStop(1, 'rgba(46,61,77,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    objects.sort(
      (a, b) =>
        a.points.reduce((n, v) => n + depth(v), 0) / a.points.length -
        b.points.reduce((n, v) => n + depth(v), 0) / b.points.length,
    );
    for (const f of objects) paint(f);
  }
  dispose() {
    this.timer?.reset();
    this.timer = null;
    this.gl?.deleteBuffer(this.buffer);
    this.gl?.deleteProgram(this.program);
    for (const batch of this.staticBatches) this.gl?.deleteBuffer(batch.buffer);
    this.staticBatches = [];
    this.staticStream.clear();
    this.geometry.clear();
    this.shapes.clear();
    this.stream.clear();
    this.gpuCapacity = 0;
    delete this.canvas.dataset.renderer;
  }
}
