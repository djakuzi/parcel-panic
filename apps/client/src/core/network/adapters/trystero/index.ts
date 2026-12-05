import type { Join, Transport, TransportCallbacks } from '../../types.js';

export class TrysteroTransport implements Transport {
  private room: ReturnType<Join> | null = null;
  private action: ReturnType<ReturnType<Join>['makeAction']> | null = null;
  private closed = false;

  constructor(
    private readonly config: Parameters<Join>[0],
    private readonly roomId: string,
    private readonly actionName: string,
    private readonly load: () => Promise<Join> = async () => {
      const lib = await import('trystero');
      return lib.joinRoom as unknown as Join;
    },
  ) {}

  async connect(callbacks: TransportCallbacks): Promise<void> {
    const join = await this.load();
    if (this.closed) return;
    this.room = join(this.config, this.roomId);
    this.action = this.room.makeAction(this.actionName);
    this.action.onMessage((raw, { peerId }) => {
      if (!this.closed) callbacks.message(raw, peerId);
    });
    this.room.onPeerJoin(({ peerId }) => {
      if (!this.closed) callbacks.joined(peerId);
    });
    this.room.onPeerLeave(({ peerId }) => {
      if (!this.closed) callbacks.left(peerId);
    });
    this.room.onError(() => {
      if (!this.closed) callbacks.error();
    });
  }

  get isOpen(): boolean {
    return this.action !== null;
  }

  send(data: string, peerId: string): Promise<void> {
    return this.action?.send(data, { target: peerId }) ?? Promise.resolve();
  }

  close(): void {
    this.closed = true;
    void this.room?.leave().catch(() => {});
    this.room = null;
    this.action = null;
  }
}
