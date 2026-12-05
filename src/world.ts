export type Kind = 'standard' | 'heavy' | 'magnet' | 'volatile' | 'slippery';
export type Difficulty = 'rookie' | 'normal' | 'chaos';
export type EventKind = 'calm' | 'wind' | 'blackout' | 'surge';
export type Input = { x: number; z: number; grab: number; dash: number; stabilize: number };
export type Body = { x: number; z: number; vx: number; vz: number };
export type Player = Body & {
  held: number;
  energy: number;
  grab: number;
  dash: number;
  stabilize: number;
  cooldown: number;
  facingX: number;
  facingZ: number;
};
export type Parcel = Body & { id: number; kind: Kind; target: number; heat: number; age: number };
export type World = {
  tick: number;
  seed: number;
  difficulty: Difficulty;
  players: Player[];
  parcels: Parcel[];
  score: number;
  delivered: number;
  quota: number;
  integrity: number;
  time: number;
  event: EventKind;
  eventTime: number;
  spawn: number;
  nextId: number;
  combo: number;
  comboTime: number;
  status: 'running' | 'won' | 'lost';
  notice: string;
  noticeTime: number;
};
export const DT = 1 / 60;
export const BOUNDS = { x: 11, z: 7.5 };
export const TERMINALS = [
  { x: -8.5, z: -5.2, name: 'SOL / A', color: '#ffbb59' },
  { x: 0, z: -5.2, name: 'ION / B', color: '#63e3d5' },
  { x: 8.5, z: -5.2, name: 'VOID / C', color: '#ed87aa' },
] as const;
export const KINDS: Kind[] = ['standard', 'heavy', 'magnet', 'volatile', 'slippery'];
export const EVENTS: EventKind[] = ['calm', 'wind', 'blackout', 'surge'];
export const DIFFICULTIES: Difficulty[] = ['rookie', 'normal', 'chaos'];
export const EMPTY_INPUT: Input = { x: 0, z: 0, grab: 0, dash: 0, stabilize: 0 };
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const dist = (a: Body | { x: number; z: number }, b: Body | { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const mass = (p: Parcel) => (p.kind === 'heavy' ? 3.4 : p.kind === 'magnet' ? 1.6 : 1);
const radius = (p: Parcel) => (p.kind === 'heavy' ? 0.75 : 0.52);
const notice = (w: World, message: string) => {
  w.notice = message;
  w.noticeTime = 2.8;
};
export function random(w: World) {
  w.seed = (Math.imul(1664525, w.seed) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}
export function createWorld(
  count: 1 | 2,
  difficulty: Difficulty = 'normal',
  seed = Date.now() >>> 0,
): World {
  const w: World = {
    tick: 0,
    seed: seed >>> 0,
    difficulty,
    players: Array.from({ length: count }, (_, i) => ({
      x: i ? 1.8 : -1.8,
      z: 2,
      vx: 0,
      vz: 0,
      held: -1,
      energy: 100,
      grab: 0,
      dash: 0,
      stabilize: 0,
      cooldown: 0,
      facingX: 0,
      facingZ: -1,
    })),
    parcels: [],
    score: 0,
    delivered: 0,
    quota: { rookie: 6, normal: 9, chaos: 12 }[difficulty] + (count === 2 ? 4 : 0),
    integrity: 100,
    time: 120,
    event: 'calm',
    eventTime: 16,
    spawn: 2,
    nextId: 1,
    combo: 0,
    comboTime: 0,
    status: 'running',
    notice: 'Смена началась. Сортируйте грузы!',
    noticeTime: 4,
  };
  for (let i = 0; i < 4; i++) spawnParcel(w, i === 0 ? 'standard' : i === 1 ? 'heavy' : undefined);
  return w;
}
export function spawnParcel(w: World, kind?: Kind) {
  if (w.parcels.length >= 18) return;
  const x = (random(w) - 0.5) * 16,
    z = 4.4 + random(w) * 1.8;
  w.parcels.push({
    id: w.nextId++,
    kind: kind ?? KINDS[Math.floor(random(w) * KINDS.length)],
    target: Math.floor(random(w) * 3),
    x,
    z,
    vx: 0,
    vz: 0,
    heat: 0,
    age: 0,
  });
}
function bound(b: Body, r: number) {
  for (const key of ['x', 'z'] as const) {
    const v = key === 'x' ? 'vx' : 'vz';
    const limit = BOUNDS[key] - r;
    if (Math.abs(b[key]) > limit) {
      b[key] = Math.sign(b[key]) * limit;
      b[v] *= -0.35;
    }
  }
}
function collide(a: Body, b: Body, ra: number, rb: number, ma: number, mb: number) {
  let dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  const min = ra + rb;
  if (d >= min) return;
  if (d < 0.0001) {
    dx = 1;
    dz = 0;
    d = 0.0001;
  }
  const nx = dx / d,
    nz = dz / d,
    ia = 1 / ma,
    ib = 1 / mb,
    sum = ia + ib;
  const overlap = min - d;
  a.x -= (nx * overlap * ia) / sum;
  a.z -= (nz * overlap * ia) / sum;
  b.x += (nx * overlap * ib) / sum;
  b.z += (nz * overlap * ib) / sum;
  const closing = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (closing < 0) {
    const j = (-1.25 * closing) / sum;
    a.vx -= j * nx * ia;
    a.vz -= j * nz * ia;
    b.vx += j * nx * ib;
    b.vz += j * nz * ib;
  }
}
export function step(w: World, inputs: readonly Input[], dt = DT) {
  if (w.status !== 'running') return;
  w.tick++;
  w.time = Math.max(0, w.time - dt);
  w.noticeTime = Math.max(0, w.noticeTime - dt);
  w.comboTime = Math.max(0, w.comboTime - dt);
  if (!w.comboTime) w.combo = 0;
  w.eventTime -= dt;
  if (w.eventTime <= 0) {
    w.event = w.event === 'calm' ? EVENTS[1 + Math.floor(random(w) * 3)] : 'calm';
    w.eventTime = w.event === 'calm' ? 12 + random(w) * 8 : 8;
    notice(
      w,
      {
        calm: 'Стабильная зона',
        wind: 'Гравитационный сквозняк!',
        blackout: 'Энергосеть нестабильна!',
        surge: 'Магнитный шторм!',
      }[w.event],
    );
  }
  for (let i = 0; i < w.players.length; i++) {
    const p = w.players[i],
      input = inputs[i] ?? EMPTY_INPUT;
    const len = Math.max(1, Math.hypot(input.x, input.z));
    const x = input.x / len,
      z = input.z / len;
    if (Math.hypot(x, z) > 0.1) {
      p.facingX = x;
      p.facingZ = z;
    }
    if (input.grab !== p.grab) {
      p.grab = input.grab;
      if (p.held >= 0) p.held = -1;
      else {
        let best = 2.1;
        for (const c of w.parcels) {
          const d = dist(p, c);
          if (d < best && (c.kind === 'heavy' || !w.players.some((other) => other.held === c.id))) {
            best = d;
            p.held = c.id;
          }
        }
      }
    }
    const held = w.parcels.find((c) => c.id === p.held);
    if (!held) p.held = -1;
    p.cooldown = Math.max(0, p.cooldown - dt);
    const speed = held?.kind === 'heavy' ? 2.9 : held ? 4.2 : 5.5;
    const friction = 1 - Math.exp(-10 * dt);
    p.vx += (x * speed - p.vx) * friction;
    p.vz += (z * speed - p.vz) * friction;
    if (input.dash !== p.dash) {
      p.dash = input.dash;
      if (p.energy >= 24 && p.cooldown === 0) {
        p.energy -= 24;
        p.cooldown = 0.75;
        p.vx += p.facingX * 12;
        p.vz += p.facingZ * 12;
      }
    }
    if (input.stabilize !== p.stabilize) {
      p.stabilize = input.stabilize;
      if (p.energy >= 20) {
        p.energy -= 20;
        for (const c of w.parcels)
          if (dist(p, c) < 3.2) {
            c.heat = Math.max(0, c.heat - 6);
            c.vx *= 0.2;
            c.vz *= 0.2;
          }
        notice(w, 'Стабилизирующий импульс');
      }
    }
    p.energy = clamp(p.energy + dt * (w.event === 'blackout' ? 3 : 13), 0, 100);
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    bound(p, 0.45);
  }
  for (const c of w.parcels) {
    c.age += dt;
    const holders = w.players.filter((p) => p.held === c.id);
    for (const p of holders) {
      const dx = p.x + p.facingX * 0.85 - c.x,
        dz = p.z + p.facingZ * 0.85 - c.z;
      const k = 19 / mass(c);
      c.vx += dx * k * dt;
      c.vz += dz * k * dt;
      if (dist(p, c) > 4) p.held = -1;
    }
    if (c.kind === 'volatile') c.heat = Math.max(0, c.heat + dt * (holders.length ? 1.25 : -0.25));
    if (w.event === 'wind') {
      c.vx += (dt * 2.7) / mass(c);
      c.vz += dt * 0.6;
    }
    if (c.kind === 'magnet' || w.event === 'surge')
      for (const other of w.parcels) {
        if (other === c) continue;
        const d = dist(c, other);
        if (d > 0.8 && d < 3.4) {
          const f = ((3.4 - d) * dt * (w.event === 'surge' ? 2.2 : 1.4)) / mass(other);
          other.vx += ((c.x - other.x) / d) * f;
          other.vz += ((c.z - other.z) / d) * f;
        }
      }
    const drag = Math.exp(-dt * (holders.length ? 4.5 : c.kind === 'slippery' ? 0.65 : 2.4));
    c.vx *= drag;
    c.vz *= drag;
    const speed = Math.hypot(c.vx, c.vz);
    if (speed > 13) {
      c.vx *= 13 / speed;
      c.vz *= 13 / speed;
    }
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    bound(c, radius(c));
  }
  for (let i = 0; i < w.parcels.length; i++) {
    const a = w.parcels[i];
    for (let j = i + 1; j < w.parcels.length; j++) {
      const b = w.parcels[j];
      collide(a, b, radius(a), radius(b), mass(a), mass(b));
    }
    for (const p of w.players) if (p.held !== a.id) collide(p, a, 0.42, radius(a), 1.6, mass(a));
    bound(a, radius(a));
  }
  if (w.players.length === 2) collide(w.players[0], w.players[1], 0.45, 0.45, 1, 1);
  const remove = new Set<number>();
  for (const c of w.parcels) {
    if (c.heat >= 10) {
      remove.add(c.id);
      w.integrity -= 18;
      w.combo = 0;
      for (const o of w.parcels) {
        const d = dist(c, o);
        if (d > 0.01 && d < 4) {
          o.vx += ((o.x - c.x) / d) * (4 - d) * 2;
          o.vz += ((o.z - c.z) / d) * (4 - d) * 2;
        }
      }
      notice(w, 'Разрыв контейнера −18%');
      continue;
    }
    const terminal = TERMINALS.findIndex((t) => dist(t, c) < 1.35);
    if (terminal >= 0 && !w.players.some((p) => p.held === c.id) && Math.hypot(c.vx, c.vz) < 2.5) {
      remove.add(c.id);
      if (terminal === c.target) {
        w.delivered++;
        w.combo++;
        w.comboTime = 12;
        w.score += 100 + Math.min(w.combo - 1, 5) * 25 + (c.kind === 'heavy' ? 50 : 0);
        notice(w, `Доставка принята ×${w.combo}`);
      } else {
        w.integrity -= 12;
        w.combo = 0;
        notice(w, 'Ошибка сортировки −12%');
      }
    }
  }
  w.parcels = w.parcels.filter((c) => !remove.has(c.id));
  for (const p of w.players) if (remove.has(p.held)) p.held = -1;
  w.spawn -= dt;
  if (w.spawn <= 0) {
    spawnParcel(w);
    w.spawn =
      { rookie: 6, normal: 4.7, chaos: 3.2 }[w.difficulty] / (w.players.length === 2 ? 1.35 : 1);
    if (w.parcels.length >= 14) {
      w.integrity -= 4;
      notice(w, 'Переполнение склада −4%');
    }
  }
  w.integrity = clamp(w.integrity, 0, 100);
  if (w.integrity <= 0) w.status = 'lost';
  else if (w.delivered >= w.quota) w.status = 'won';
  else if (w.time <= 0) w.status = 'lost';
}
export function interpolate(a: World, b: World, t: number): World {
  const blend = <T extends Body>(x: T | undefined, y: T): T =>
    x ? { ...y, x: x.x + (y.x - x.x) * t, z: x.z + (y.z - x.z) * t } : y;
  return {
    ...b,
    players: b.players.map((p, i) => blend(a.players[i], p)),
    parcels: b.parcels.map((p) =>
      blend(
        a.parcels.find((o) => o.id === p.id),
        p,
      ),
    ),
  };
}
