import { decode, type Message } from './protocol.js';
// Minimal adapter surface; the library is loaded only when opening a room.
type Peer = { peerId: string };
type Action = {
  send(data: string, options: { target: string }): Promise<void>;
  onMessage(cb: (data: unknown, peer: Peer) => void): unknown;
};
type Room = {
  makeAction(name: string): Action;
  onPeerJoin(cb: (peer: Peer) => void): unknown;
  onPeerLeave(cb: (peer: Peer) => void): unknown;
  onError(cb: (error: unknown) => void): unknown;
  leave(): Promise<void>;
};
type Join = (
  config: {
    appId: string;
    identity: 'none';
    password: string;
    maxReceiveBytes: number;
    maxUsers: number;
  },
  code: string,
) => Room;
export const roomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
export const validCode = (code: string) => /^[0-9a-f]{24}$/.test(code);
export class Network {
  private room: Room | null = null;
  private action: Action | null = null;
  private peer: string | null = null;
  private reserved: string | null = null;
  private token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
  private closed = false;
  private busy = false;
  private seq = -1;
  private limitStart = 0;
  private count = 0;
  constructor(
    readonly role: 'host' | 'guest',
    readonly code: string,
    private callbacks: {
      ready: () => void;
      lost: () => void;
      message: (m: Message) => void;
      error: (s: string) => void;
    },
    private load: () => Promise<Join> = async () => {
      const lib = await import('trystero');
      return lib.joinRoom as unknown as Join;
    },
  ) {}
  async connect() {
    try {
      const join = await this.load();
      if (this.closed) return;
      this.room = join(
        {
          appId: 'parcel-panic.v1.7a51f2',
          identity: 'none',
          password: this.code,
          maxReceiveBytes: 65536,
          maxUsers: 2,
        },
        this.code,
      );
      this.action = this.room.makeAction('parcel-v1');
      this.action.onMessage((raw, { peerId }) => {
        if (this.closed) return;
        const m = decode(raw);
        if (!m) return;
        if (m.type === 'hello') {
          if (m.role === this.role) return;
          if ((this.peer && this.peer !== peerId) || (this.reserved && this.reserved !== m.token)) {
            this.direct({ v: 1, type: 'reject' }, peerId);
            return;
          }
          const first = !this.peer;
          this.peer = peerId;
          this.reserved = m.token;
          if (first) {
            this.seq = -1;
            this.direct({ v: 1, type: 'hello', role: this.role, token: this.token }, peerId);
            this.callbacks.ready();
          }
          return;
        }
        if (m.type === 'reject' && !this.peer) {
          this.callbacks.error('Комната занята или уже зарезервирована.');
          return;
        }
        if (peerId !== this.peer) return;
        const now = performance.now();
        if (now - this.limitStart > 1000) {
          this.limitStart = now;
          this.count = 0;
        }
        if (++this.count > 90) return;
        if (m.type === 'input') {
          if (this.role !== 'host' || m.seq <= this.seq) return;
          this.seq = m.seq;
        }
        if ((m.type === 'state' || m.type === 'lobby') && this.role !== 'guest') return;
        if (m.type === 'ping') {
          this.direct({ v: 1, type: 'pong', at: m.at }, peerId);
          return;
        }
        this.callbacks.message(m);
      });
      this.room.onPeerJoin(({ peerId }) => {
        this.direct({ v: 1, type: 'hello', role: this.role, token: this.token }, peerId);
      });
      this.room.onPeerLeave(({ peerId }) => {
        if (peerId === this.peer) {
          this.peer = null;
          this.callbacks.lost();
        }
      });
      this.room.onError(() =>
        this.callbacks.error('Сигналинг или WebRTC недоступен. Попробуйте другую сеть.'),
      );
    } catch (e) {
      if (!this.closed)
        this.callbacks.error(
          `Не удалось открыть P2P: ${e instanceof Error ? e.message : String(e)}`,
        );
    }
  }
  private direct(m: Message, peer: string) {
    void this.action?.send(JSON.stringify(m), { target: peer }).catch(() => {});
  }
  send(m: Message) {
    if (!this.peer || !this.action) return;
    if (m.type === 'state' || m.type === 'input') {
      if (this.busy) return;
      this.busy = true;
      void this.action
        .send(JSON.stringify(m), { target: this.peer })
        .catch(() => {})
        .finally(() => {
          this.busy = false;
        });
    } else this.direct(m, this.peer);
  }
  get connected() {
    return this.peer !== null;
  }
  close() {
    this.closed = true;
    this.peer = null;
    void this.room?.leave().catch(() => {});
    this.room = null;
    this.action = null;
  }
}
