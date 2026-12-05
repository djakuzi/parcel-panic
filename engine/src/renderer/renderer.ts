import type { Color, RenderScene } from './types.js';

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
    gl.clearColor(0.77, 0.86, 0.87, 1);
  }
  private box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    yaw = 0,
  ) {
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
      [0, 1, 2, 3, 0.76],
      [4, 5, 6, 7, 0.88],
      [0, 4, 7, 3, 0.78],
      [1, 5, 6, 2, 0.92],
      [3, 2, 6, 7, 1.08],
      [0, 1, 5, 4, 0.4],
    ];
    const cosine = Math.cos(yaw),
      sine = Math.sin(yaw);
    const normals = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [0, 0],
      [0, 0],
    ];
    for (const [face, [a, b, c, e, baseShade]] of faces.entries())
      for (const n of [a, b, c, a, c, e]) {
        const p = pts[n];
        const [nx, nz] = normals[face];
        const rx = nx * cosine - nz * sine,
          rz = nx * sine + nz * cosine;
        const shade = face < 4 ? 0.78 + 0.17 * Math.max(0, rx * 0.6 + rz * 0.8) : baseShade;
        this.data.push(
          p[0] * cosine - p[2] * sine + x,
          p[1] + y,
          p[0] * sine + p[2] * cosine + z,
          ...color.map((v) => Math.min(1, v * shade)),
        );
      }
  }
  draw(scene: RenderScene, quality: number) {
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
    for (const box of scene.boxes) this.box(...box);
    this.groundEnd = scene.groundCount * 216;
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
    ctx.fillStyle = '#c4dbde';
    ctx.fillRect(0, 0, W, H);
    const boxes: { depth: number; start: number }[] = [];
    const boxSize = 216;
    const paint = (start: number) => {
      const depth = (face: number) => {
        let total = 0;
        for (let j = 0; j < 36; j += 6)
          total +=
            0.38 * this.data[start + face * 36 + j] + 0.64 * this.data[start + face * 36 + j + 2];
        return total;
      };
      for (const face of [depth(0) > depth(1) ? 0 : 1, depth(2) > depth(3) ? 2 : 3, 4]) {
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
