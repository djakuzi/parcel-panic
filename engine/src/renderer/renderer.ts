import { meshBox, shadowMesh, type Face, type Vertex } from './mesh.js';
import type { CameraCommand, Color, RenderScene, ShadowCommand } from './types.js';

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
    const blend = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : 1 - Math.exp(-dt * 7);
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
    const ground: Face[] = [],
      objects: Face[] = [];
    scene.boxes.forEach((box, i) =>
      (i < scene.groundCount ? ground : objects).push(...meshBox(box, scene.light)),
    );
    const shadows = scene.shadows ?? [];
    if (!gl) {
      this.drawSoftware(W, H, k, ground, objects, shadows);
      return;
    }
    const data: number[] = [];
    const vertex = (p: Vertex, color: Color, alpha = 1) => data.push(...p, ...color, alpha);
    const append = (faces: Face[]) => {
      for (const f of faces)
        for (let i = 1; i < f.points.length - 1; i++) {
          vertex(f.points[0], f.color);
          vertex(f.points[i], f.color);
          vertex(f.points[i + 1], f.color);
        }
    };
    append(ground);
    const groundEnd = data.length / 7;
    for (const shadow of shadows)
      for (const triangle of shadowMesh(shadow))
        for (const v of triangle) vertex(v.point, [0.18, 0.24, 0.3], v.alpha);
    const shadowEnd = data.length / 7;
    append(objects);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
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
    gl.drawArrays(gl.TRIANGLES, shadowEnd, data.length / 7 - shadowEnd);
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
    delete this.canvas.dataset.renderer;
  }
}
