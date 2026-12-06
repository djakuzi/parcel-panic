export interface SessionActions {
  home(): void;
  soloMenu(): void;
  multiMenu(): void;
  startSolo(): void;
  createRoom(): void;
  joinRoom(code: string): void;
  launch(): void;
  copyInvite(): void;
  resume(): void;
  retry(): void;
  showHelp(): void;
  showSettings(): void;
  showProfile(): void;
  back(): void;
}
