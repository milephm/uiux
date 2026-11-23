/** Pending first (oldest first), then decided (newest first). */
export function pendingFirst<T extends { status: string; createdAt: string }>(items: T[]): T[] {
  const at = (x: T) => Date.parse(x.createdAt);
  const pending = items.filter((x) => x.status === 'pending').sort((a, b) => at(a) - at(b));
  const decided = items.filter((x) => x.status !== 'pending').sort((a, b) => at(b) - at(a));
  return [...pending, ...decided];
}
