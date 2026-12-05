export function parseInvite(hash: string): string | null {
  return hash.match(/^#room=([0-9a-f]{24})$/)?.[1] ?? null;
}

export function inviteUrl(href: string, code: string): string {
  const url = new URL(href);
  url.hash = `room=${code}`;
  return url.toString();
}
