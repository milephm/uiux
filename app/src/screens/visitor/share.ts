import { useEffect, useState } from 'react';

const MESSAGE_MS = 4000;

/** Shares a link with the system sheet when there is one, else copies it. */
export async function shareLink(url: string, title: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** Share action plus the feedback to show: 'copied' or 'failed', cleared after a few seconds. */
export function useShare(title: string): { feedback: 'copied' | 'failed' | null; share: () => Promise<void> } {
  const [feedback, setFeedback] = useState<'copied' | 'failed' | null>(null);
  useEffect(() => {
    if (feedback === null) return undefined;
    const id = window.setTimeout(() => setFeedback(null), MESSAGE_MS);
    return () => window.clearTimeout(id);
  }, [feedback]);
  const share = async () => {
    const result = await shareLink(window.location.href, title);
    setFeedback(result === 'shared' ? null : result);
  };
  return { feedback, share };
}
