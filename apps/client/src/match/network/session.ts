import {
  MAX_RECEIVE_BYTES,
  NETWORK_APP_ID,
  NETWORK_CHANNEL,
} from '../../config/configs/network.js';
import { decode, type Message } from './protocol.js';
import { TrysteroTransport, type Join, type Transport } from '../../core/index.js';
export const roomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
export const validCode = (code: string) => /^[0-9a-f]{24}$/.test(code);
export type NetworkMetrics = {
  stateSent: number;
  stateReceived: number;
  stateCharsSent: number;
  stateCharsReceived: number;
  inputSent: number;
  inputReceived: number;
  busyDrops: number;
  sendErrors: number;
};

export class Network {
  private flow: NetworkMetrics = {
    stateSent: 0,
    stateReceived: 0,
    stateCharsSent: 0,
    stateCharsReceived: 0,
    inputSent: 0,
    inputReceived: 0,
    busyDrops: 0,
    sendErrors: 0,
  };

  metrics(): NetworkMetrics {
    return { ...this.flow };
  }

  private transport: Transport;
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
    load?: () => Promise<Join>,
  ) {
    this.transport = new TrysteroTransport(
      {
        appId: NETWORK_APP_ID,
        identity: 'none',
        password: this.code,
        maxReceiveBytes: MAX_RECEIVE_BYTES,
        maxUsers: 2,
      },
      this.code,
      NETWORK_CHANNEL,
      load,
    );
  }
  async connect() {
    try {
      await this.transport.connect({
        message: (raw, peerId) => {
          if (this.closed) return;
          const m = decode(raw);
          if (!m) return;
          if (m.type === 'hello') {
            if (m.role === this.role) return;
            if (
              (this.peer && this.peer !== peerId) ||
              (this.reserved && this.reserved !== m.token)
            ) {
              this.direct({ v: 5, type: 'reject' }, peerId);
              return;
            }
            const first = !this.peer;
            this.peer = peerId;
            this.reserved = m.token;
            if (first) {
              this.seq = -1;
              this.direct({ v: 5, type: 'hello', role: this.role, token: this.token }, peerId);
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
            this.direct({ v: 5, type: 'pong', at: m.at }, peerId);
            return;
          }
          if (m.type === 'state') {
            this.flow.stateReceived++;
            this.flow.stateCharsReceived += typeof raw === 'string' ? raw.length : 0;
          }
          if (m.type === 'input') this.flow.inputReceived++;
          this.callbacks.message(m);
        },
        joined: (peerId) => {
          this.direct({ v: 5, type: 'hello', role: this.role, token: this.token }, peerId);
        },
        left: (peerId) => {
          if (peerId === this.peer) {
            this.peer = null;
            this.callbacks.lost();
          }
        },
        error: () =>
          this.callbacks.error('Сигналинг или WebRTC недоступен. Попробуйте другую сеть.'),
      });
    } catch (e) {
      if (!this.closed)
        this.callbacks.error(
          `Не удалось открыть P2P: ${e instanceof Error ? e.message : String(e)}`,
        );
    }
  }
  private direct(m: Message, peer: string) {
    void this.transport.send(JSON.stringify(m), peer).catch(() => {});
  }
  send(m: Message) {
    if (!this.peer || !this.transport.isOpen) return;
    if (m.type === 'state' || m.type === 'input') {
      if (this.busy) {
        this.flow.busyDrops++;
        return;
      }
      this.busy = true;
      const payload = JSON.stringify(m);
      if (m.type === 'state') {
        this.flow.stateSent++;
        this.flow.stateCharsSent += payload.length;
      } else this.flow.inputSent++;
      void this.transport
        .send(payload, this.peer)
        .catch(() => {
          this.flow.sendErrors++;
        })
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
    this.transport.close();
  }
}
