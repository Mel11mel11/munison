import { hashString } from '../music/dna';

// Same pick for everyone on the same Berlin day, without promising fresh news daily.
export function pickDaily<T extends { id: string }>(items: T[], day: string, salt: string): T | undefined {
  if (!items.length) return undefined;
  const sorted = [...items].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[hashString(`${day}:${salt}`) % sorted.length];
}
