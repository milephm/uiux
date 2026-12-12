import { useCallback, useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useT } from '../i18n';
import { useOnline } from '../state/useOnline';
import { Button } from './Button';

type Phase = 'idle' | 'loading' | 'playing';

const sayUrl = (text: string) => `/api/say?q=${encodeURIComponent(text)}`;

function vietnameseVoice(): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === 'undefined') return undefined;
  return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().replace('_', '-').startsWith('vi'));
}

/** True when this phone can read Vietnamese aloud by itself (the fallback when the server cannot be reached). */
function useOwnVoice(): boolean {
  const [has, setHas] = useState(() => vietnameseVoice() !== undefined);
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return;
    const update = () => setHas(vietnameseVoice() !== undefined);
    update();
    speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, []);
  return has;
}

/** Whether this phrase was heard before and is still on the phone. Only asked while offline. */
function useKept(text: string, asked: boolean): boolean {
  const [kept, setKept] = useState(false);
  useEffect(() => {
    if (!asked || typeof caches === 'undefined') return;
    let live = true;
    caches.match(sayUrl(text)).then((r) => { if (live) setKept(r !== undefined); }, () => undefined);
    return () => { live = false; };
  }, [text, asked]);
  return kept;
}

/**
 * Plays `text` in Vietnamese: the recording from our server (kept by the service worker for next time), or, when that
 * cannot be reached, the phone's own Vietnamese voice. A second tap stops it. `name` is what the screen reader hears.
 */
export function SayButton({ text, name, label, stopLabel, className }: { text: string; name: string; label?: string; stopLabel?: string; className?: string }) {
  const tr = useT();
  const online = useOnline();
  const ownVoice = useOwnVoice();
  const kept = useKept(text, !online);
  const [phase, setPhase] = useState<Phase>('idle');
  const [failed, setFailed] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    abort.current?.abort();
    abort.current = null;
    audio.current?.pause();
    audio.current = null;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    setPhase('idle');
  }, []);
  useEffect(() => stop, [stop]);

  const speak = (): boolean => {
    const voice = vietnameseVoice();
    if (!voice || typeof SpeechSynthesisUtterance === 'undefined') return false;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.onend = () => setPhase('idle');
    u.onerror = () => setPhase('idle');
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    setPhase('playing');
    return true;
  };

  const start = async () => {
    setFailed(false);
    setPhase('loading');
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const res = await fetch(sayUrl(text), { signal: ctl.signal });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      if (ctl.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      objectUrl.current = url;
      const el = new Audio(url);
      el.onended = stop;
      el.onerror = stop;
      audio.current = el;
      await el.play();
      if (!ctl.signal.aborted) setPhase('playing');
    } catch {
      if (ctl.signal.aborted) return;
      stop();
      if (!speak()) setFailed(true);
    }
  };

  const active = phase !== 'idle';
  const unavailable = !online && !kept && !ownVoice;
  const word = label ?? tr('say.listen');
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <Button variant="secondary" size="sm" disabled={unavailable} aria-pressed={active}
        aria-label={tr(active ? 'say.stopLabel' : 'say.label', { name })}
        onClick={() => { if (active) stop(); else void start(); }}
        className={className}>
        {active ? <Square size={16} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
        {active ? (stopLabel ?? tr('say.stop')) : word}
      </Button>
      {unavailable && <span className="text-xs text-muted-foreground">{tr('say.offline')}</span>}
      {failed && <span role="status" className="text-xs text-muted-foreground">{tr('say.failed')}</span>}
    </span>
  );
}
