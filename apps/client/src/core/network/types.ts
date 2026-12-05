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
export type Join = (
  config: {
    appId: string;
    identity: 'none';
    password: string;
    maxReceiveBytes: number;
    maxUsers: number;
  },
  code: string,
) => Room;

export type TransportCallbacks = {
  message: (raw: unknown, peerId: string) => void;
  joined: (peerId: string) => void;
  left: (peerId: string) => void;
  error: () => void;
};

export interface Transport {
  readonly isOpen: boolean;
  connect(callbacks: TransportCallbacks): Promise<void>;
  send(data: string, peerId: string): Promise<void>;
  close(): void;
}
