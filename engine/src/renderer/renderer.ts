import { shadowMesh, shadeFace, sunlight, type Face, type Vertex } from './mesh.js';
import { GeometryCache } from './geometryCache.js';
import { VertexStream } from './vertexStream.js';
import type {
  CameraCommand,
  Color,
  RenderScene,
  RendererMetrics,
  ShadowCommand,
} from './types.js';

const cameraDefault: CameraCommand = { zoom: 1, offsetX: 0, offsetY: 0 };
const depth = (v: Vertex) => 0.38 * v[0] + 0.64 * v[2] + 0.66 * v[1];
const colorCss = (c: Color) => 'rgb(' + c.map((v) => Math.round(v * 255)).join(',') + ')';

export class Renderer {
  private gl: WebGLRenderingContext | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private program!: WebGLProgram;
  private buffer!: WebGLBuffer;
  private pos = 0;
  private col = 0;
  private aspect!: WebGLUniformLocation;
  private scale!: WebGLUniformLocation;
  private offset!: WebGLUniformLocation;
  private camera = { ...cameraDefault };
  private last = 0;
  private geometry = new GeometryCache();
  private stream = new VertexStream();
  private gpuCapacity = 0;
  private motion = matchMedia('(prefers-reduced-motion: reduce)');
  private lastMetrics: RendererMetrics = {
    cacheHits: 0,
    cacheMisses: 0,
    vertices: 0,
    drawCalls: 0,
    uploadBytes: 0,
    bufferBytes: 0,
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
      `attribute vec3 aPos;attribute vec4 aColor;uniform float uAspect;uniform float uScale;uniform vec2 uOffset;varying vec4 vColor;void main(){float sx=.86*aPos.x-.51*aPos.z;float sy=-.34*aPos.x-.57*aPos.z+.75*aPos.y;float depth=.38*aPos.x+.64*aPos.z+.66*aPos.y;gl_Position=vec4(sx*uScale/uAspect+uOffset.x,(sy+.7)*uScale+uOffset.y,-depth*.025,1.);vColor=aColor;}`,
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
  draw(scene: RenderScene, quality: number) {
    const gl = this.gl;
    const dpr = Math.min(devicePixelRatio, quality);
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
      this.drawSoftware(W, H, k, ground, objects, shadows);
      this.lastMetrics = {
        cacheHits: this.geometry.hits,
        cacheMisses: this.geometry.misses,
        vertices: 0,
        drawCalls: 0,
        uploadBytes: 0,
        bufferBytes: 0,
      };
      return;
    }
    const stream = this.stream;
    stream.reset();
    const lit: Color = [0, 0, 0];
    const append = (from: number, to: number) => {
      for (let j = from; j < to; j++) {
        const box = scene.boxes[j];
        for (const face of this.geometry.get(box)) {
          shadeFace(face.normal, box[6], sun, lit);
          for (let i = 1; i < face.points.length - 1; i++) {
            stream.append(face.points[0], lit);
            stream.append(face.points[i], lit);
            stream.append(face.points[i + 1], lit);
          }
        }
      }
    };
    const groundCount = Math.min(scene.groundCount, scene.boxes.length);
    append(0, groundCount);
    const groundEnd = stream.vertices;
    const shadowColor: Color = [0.18, 0.24, 0.3];
    for (const shadow of shadows)
      for (const triangle of shadowMesh(shadow))
        for (const v of triangle) stream.append(v.point, shadowColor, v.alpha);
    const shadowEnd = stream.vertices;
    append(groundCount, scene.boxes.length);
    const data = stream.view();
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    if (this.gpuCapacity !== stream.capacityBytes) {
      this.gpuCapacity = stream.capacityBytes;
      gl.bufferData(gl.ARRAY_BUFFER, this.gpuCapacity, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.enableVertexAttribArray(this.pos);
    gl.vertexAttribPointer(this.pos, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(this.col);
    gl.vertexAttribPointer(this.col, 4, gl.FLOAT, false, 28, 12);
    gl.uniform1f(this.aspect, W / H);
    gl.uniform1f(this.scale, k);
    gl.uniform2f(this.offset, this.camera.offsetX, this.camera.offsetY);
    gl.drawArrays(gl.TRIANGLES, 0, groundEnd);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, groundEnd, shadowEnd - groundEnd);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, shadowEnd, stream.vertices - shadowEnd);
    this.lastMetrics = {
      cacheHits: this.geometry.hits,
      cacheMisses: this.geometry.misses,
      vertices: stream.vertices,
      drawCalls: 3,
      uploadBytes: data.byteLength,
      bufferBytes: this.gpuCapacity,
    };
  }
  private drawSoftware(
    W: number,
    H: number,
    k: number,
    ground: Face[],
    objects: Face[],
    shadows: readonly ShadowCommand[],
  ) {
    const ctx = this.ctx!;
    const project = (v: Vertex): [number, number] => [
      W / 2 + ((0.86 * v[0] - 0.51 * v[2]) * k * H + this.camera.offsetX * W) / 2,
      H / 2 -
        (((-0.34 * v[0] - 0.57 * v[2] + 0.75 * v[1] + 0.7) * k + this.camera.offsetY) * H) / 2,
    ];
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, '#def0f5');
    gradient.addColorStop(1, '#b4d4df');
    ctx.fillStyle = gradient;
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
    this.gl?.deleteBuffer(this.buffer);
    this.gl?.deleteProgram(this.program);
    this.geometry.clear();
    this.stream.clear();
    this.gpuCapacity = 0;
    delete this.canvas.dataset.renderer;
  }
}
