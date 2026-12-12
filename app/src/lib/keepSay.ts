let started = false;

/**
 * Fetches the recording of each phrase once per visit, so the service worker keeps it and "Listen" works offline later.
 * Two at a time, and a failure is ignored: the phrase can still be read from the screen.
 */
export async function keepSay(phrases: readonly string[]): Promise<void> {
  if (started || typeof fetch === 'undefined') return;
  started = true;
  const queue = [...phrases];
  const worker = async () => {
    for (let q = queue.shift(); q !== undefined; q = queue.shift()) {
      try {
        await fetch(`/api/say?q=${encodeURIComponent(q)}`);
      } catch {
        // Offline or refused: nothing to keep.
      }
    }
  };
  await Promise.all([worker(), worker()]);
}

/** For tests: forget that the phrases were kept. */
export function resetKeepSay(): void {
  started = false;
}
