export type Identity = { id: string; email: string; name: string };
export type Picture = { bytes: Uint8Array; type: string };
export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (!parts[0]) return null;
  const first = Array.from(parts[0]);
  return (
    parts.length === 1
      ? first.slice(0, 2).join("")
      : first[0] + Array.from(parts.at(-1)!)[0]
  ).toUpperCase();
}
export class Unauthorized extends Error {}
