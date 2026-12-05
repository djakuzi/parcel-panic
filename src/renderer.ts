import { TERMINALS, type World, type Parcel } from './world.js';
type Color = [number, number, number];
const rgb = (h: string): Color => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];
const C = {
  floor: rgb('#253943'),
  dark: rgb('#14232d'),
  edge: rgb('#3e5966'),
  white: rgb('#dce9e7'),
  blue: rgb('#72c9f2'),
  black: rgb('#0b1b27'),
  orange: rgb('#fbb75c'),
  red: rgb('#fa6a73'),
};
export class Renderer {
  private gl: WebGLRenderingContext | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private program!: WebGLProgram;
  private buffer!: WebGLBuffer;
  private data: number[] = [];
  private pos = 0;
  private col = 0;
  private aspect!: WebGLUniformLocation;
  private scale!: WebGLUniformLocation;
  private zoom = 1;
  private groundEnd = 0;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) {
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) throw Error('Графический контекст недоступен.');
      return;
    }
    this.gl = gl;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s) || 'Shader');
      return s;
    };
    const vs = shader(
      gl.VERTEX_SHADER,
      `attribute vec3 aPos;attribute vec3 aColor;uniform float uAspect;uniform float uScale;varying vec3 vColor;void main(){float sx=.86*aPos.x-.51*aPos.z;float sy=-.34*aPos.x-.57*aPos.z+.75*aPos.y;float depth=.38*aPos.x+.64*aPos.z+.66*aPos.y;gl_Position=vec4(sx*uScale/uAspect,(sy+.7)*uScale,-depth*.025,1.);vColor=aColor;}`,
    );
    const fs = shader(
      gl.FRAGMENT_SHADER,
      `precision mediump float;varying vec3 vColor;void main(){gl_FragColor=vec4(vColor,1.);}`,
    );
    const p = gl.createProgram()!;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('WebGL link failed');
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.program = p;
    this.buffer = gl.createBuffer()!;
    this.pos = gl.getAttribLocation(p, 'aPos');
    this.col = gl.getAttribLocation(p, 'aColor');
    this.aspect = gl.getUniformLocation(p, 'uAspect')!;
    this.scale = gl.getUniformLocation(p, 'uScale')!;
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.025, 0.045, 0.07, 1);
  }
  private box(x: number, y: number, z: number, w: number, h: number, d: number, color: Color) {
    const X = w / 2,
      Y = h / 2,
      Z = d / 2;
    const pts = [
      [-X, -Y, -Z],
      [X, -Y, -Z],
      [X, Y, -Z],
      [-X, Y, -Z],
      [-X, -Y, Z],
      [X, -Y, Z],
      [X, Y, Z],
      [-X, Y, Z],
    ];
    const faces = [
      [0, 1, 2, 3, 0.53],
      [4, 5, 6, 7, 0.83],
      [0, 4, 7, 3, 0.62],
      [1, 5, 6, 2, 0.95],
      [3, 2, 6, 7, 1.15],
      [0, 1, 5, 4, 0.4],
    ];
    for (const [a, b, c, e, shade] of faces)
      for (const n of [a, b, c, a, c, e]) {
        const p = pts[n];
        this.data.push(p[0] + x, p[1] + y, p[2] + z, ...color.map((v) => Math.min(1, v * shade)));
      }
  }
  private shadow(x: number, z: number, r: number) {
    this.box(x, 0.018, z, r * 2, 0.018, r * 1.65, C.black);
  }
  private parcel(c: Parcel, t: number) {
    const r = c.kind === 'heavy' ? 0.73 : 0.49;
    const color = rgb(TERMINALS[c.target].color);
    const y = r * 0.85 + 0.035 * Math.sin(t * 4 + c.id);
    this.shadow(c.x, c.z, r * 1.25);
    this.box(c.x, y, c.z, r * 2, r * 1.7, r * 2, color);
    this.box(c.x, y + r * 0.86, c.z, r * 1.6, 0.06, r * 1.6, C.dark);
    this.box(c.x, y + r * 0.92, c.z, r * 0.3, 0.07, r * 1.6, color);
    this.box(c.x + r + 0.01, y, c.z, 0.035, r * 0.8, r * 0.85, C.dark);
    if (c.kind === 'heavy') {
      for (const z of [-0.5, 0.5]) this.box(c.x, y, c.z + z, r * 2.04, r * 1.76, 0.1, C.dark);
    }
    if (c.kind === 'magnet') {
      this.box(c.x, y + r * 0.99, c.z, 0.48, 0.19, 0.25, C.blue);
      this.box(c.x - 0.3, y + r * 0.99, c.z, 0.15, 0.19, 0.45, C.white);
      this.box(c.x + 0.3, y + r * 0.99, c.z, 0.15, 0.19, 0.45, C.red);
    }
    if (c.kind === 'volatile') {
      this.box(
        c.x,
        y + r * 1.03,
        c.z,
        0.36,
        0.22,
        0.36,
        c.heat > 6 && Math.sin(t * 14) > 0 ? C.white : C.red,
      );
      this.box(c.x, y + r * 1.2, c.z, 0.13, 0.18, 0.13, C.orange);
    }
    if (c.kind === 'slippery') this.box(c.x, y + r * 1.03, c.z, r * 1.25, 0.12, r * 0.38, C.white);
  }
  draw(w: World | null, quality: number) {
    const gl = this.gl;
    const cw = this.canvas.clientWidth,
      ch = this.canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, quality);
    const W = Math.max(1, Math.floor(cw * dpr)),
      H = Math.max(1, Math.floor(ch * dpr));
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.data = [];
    const t = performance.now() / 1000;
    this.box(0, -0.38, 0, 22.6, 0.75, 15.6, C.dark);
    this.box(0, -0.045, 0, 22, 0.09, 15, C.floor);
    for (let x = -10; x <= 10; x += 2) this.box(x, 0.005, 0, 0.025, 0.015, 15, C.edge);
    for (let z = -7; z <= 7; z += 2) this.box(0, 0.006, z, 22, 0.016, 0.025, C.edge);
    this.groundEnd = this.data.length;
    for (const x of [-11.1, 11.1]) {
      this.box(x, 0.16, 0, 0.22, 0.32, 15.5, C.edge);
      for (let z = -7; z < 8; z += 2) this.box(x, 0.38, z, 0.4, 0.28, 0.42, C.dark);
    }
    for (const z of [-7.65, 7.65]) {
      this.box(0, 0.16, z, 22.4, 0.32, 0.23, C.edge);
      for (let x = -10; x < 11; x += 2) this.box(x, 0.34, z, 0.65, 0.1, 0.27, C.orange);
    }
    for (const term of TERMINALS) {
      const color = rgb(term.color);
      this.box(term.x, 0.045, term.z, 3.1, 0.09, 3.1, color);
      this.box(term.x, 0.105, term.z, 2.7, 0.1, 2.7, C.dark);
      for (const x of [-1.55, 1.55]) {
        this.box(term.x + x, 0.48, term.z - 1.25, 0.23, 0.95, 0.23, color);
        this.box(term.x + x, 0.98, term.z - 1.25, 0.35, 0.1, 0.35, C.white);
      }
      this.box(term.x, 1.05, term.z - 1.25, 3.35, 0.19, 0.26, color);
      this.box(term.x, 0.18, term.z, 1.8, 0.04, 0.09, color);
    }
    for (let x = -8; x <= 8; x += 2) {
      this.box(x, 0.06, 6.7, 1.8, 0.12, 0.48, C.dark);
      this.box(x, 0.13, 6.7, 0.12, 0.08, 0.48, C.orange);
    }
    if (w) {
      for (const c of w.parcels) this.parcel(c, t);
      for (let i = 0; i < w.players.length; i++) {
        const p = w.players[i];
        const color = i ? C.blue : C.white;
        this.shadow(p.x, p.z, 0.61);
        this.box(p.x, 0.45, p.z, 0.72, 0.82, 0.64, color);
        this.box(p.x, 0.99, p.z, 0.78, 0.53, 0.73, color);
        this.box(p.x, 0.99, p.z + 0.376, 0.58, 0.24, 0.025, C.black);
        this.box(p.x + 0.4, 0.45, p.z, 0.15, 0.52, 0.22, C.edge);
        this.box(p.x - 0.4, 0.45, p.z, 0.15, 0.52, 0.22, C.edge);
        for (const x of [-0.2, 0.2]) {
          this.box(p.x + x, 0.11, p.z, 0.25, 0.22, 0.43, C.dark);
          this.box(p.x + x, 0.99, p.z + 0.392, 0.1, 0.1, 0.02, C.blue);
        }
        this.box(p.x + p.facingX * 0.58, 0.06, p.z + p.facingZ * 0.58, 0.22, 0.08, 0.22, C.orange);
        const held = w.parcels.find((c) => c.id === p.held);
        if (held) {
          for (let n = 1; n < 7; n++) {
            const f = n / 7;
            this.box(
              p.x + (held.x - p.x) * f,
              0.38,
              p.z + (held.z - p.z) * f,
              0.1,
              0.1,
              0.1,
              C.orange,
            );
          }
        }
      }
    } else {
      for (let i = 0; i < 5; i++)
        this.parcel(
          {
            id: i,
            kind: ['standard', 'heavy', 'magnet', 'volatile', 'slippery'][i] as Parcel['kind'],
            target: i % 3,
            x: -5 + i * 2.5,
            z: 2 + Math.sin(i) * 1.5,
            vx: 0,
            vz: 0,
            age: 0,
            heat: 0,
          },
          t,
        );
    }
    if (!gl) {
      this.drawSoftware(W, H);
      return;
    }
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.data), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.pos);
    gl.vertexAttribPointer(this.pos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(this.col);
    gl.vertexAttribPointer(this.col, 3, gl.FLOAT, false, 24, 12);
    gl.uniform1f(this.aspect, W / H);
    gl.uniform1f(this.scale, Math.min(0.084, W / H / 17.5) * this.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, this.data.length / 6);
  }
  private drawSoftware(W: number, H: number) {
    const ctx = this.ctx!;
    const k = Math.min(0.084, W / H / 17.5) * this.zoom;
    ctx.fillStyle = '#060b12';
    ctx.fillRect(0, 0, W, H);
    const boxes: { depth: number; start: number }[] = [];
    const boxSize = 216;
    const paint = (start: number) => {
      for (const face of [1, 3, 4]) {
        const i = start + face * 36;
        const v = this.data;
        ctx.beginPath();
        for (const j of [0, 6, 12, 30]) {
          const x = W / 2 + ((0.86 * v[i + j] - 0.51 * v[i + j + 2]) * k * H) / 2;
          const y =
            H / 2 -
            ((-0.34 * v[i + j] - 0.57 * v[i + j + 2] + 0.75 * v[i + j + 1] + 0.7) * k * H) / 2;
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = `rgb(${Math.round(v[i + 3] * 255)},${Math.round(v[i + 4] * 255)},${Math.round(v[i + 5] * 255)})`;
        ctx.fill();
      }
    };
    for (let i = 0; i < this.groundEnd; i += boxSize) paint(i);
    for (let i = this.groundEnd; i < this.data.length; i += boxSize) {
      let depth = 0;
      for (let j = 0; j < boxSize; j += 6)
        depth +=
          0.38 * this.data[i + j] + 0.64 * this.data[i + j + 2] + 0.66 * this.data[i + j + 1];
      boxes.push({ depth, start: i });
    }
    boxes.sort((a, b) => a.depth - b.depth);
    for (const { start } of boxes) paint(start);
  }
  dispose() {
    this.gl?.deleteBuffer(this.buffer);
    this.gl?.deleteProgram(this.program);
  }
}
