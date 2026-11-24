import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiFailure, vendorLogin, vendorLogout, vendorMe, vendorSend } from '../../api/client';
import { displayStatus, statusLine } from '../../domain/status';
import type { StatusUpdate } from '../../domain/types';
import { vnTime } from '../../domain/time';
import type { ThreadMessage, VendorMe } from '../../shared/api';
import { useOnline } from '../../state/useOnline';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';
import '../admin/admin.css';
import './vendor.css';

const QUICK = [
  { key: '1', caption: 'Mở hàng' },
  { key: '2', caption: 'Hết hàng' },
  { key: '3', caption: 'Nghỉ' },
];

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const errorText = (e: unknown): string => (e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);

type Phase = 'loading' | 'out' | 'in';

export default function VendorPage() {
  const online = useOnline();
  const [params] = useSearchParams();
  const [phase, setPhase] = useState<Phase>('loading');
  const [me, setMe] = useState<VendorMe | null>(null);
  const [sent, setSent] = useState<ThreadMessage[]>([]);
  const [latest, setLatest] = useState<StatusUpdate | null>(null);
  const [stallNumber, setStallNumber] = useState(params.get('stall') ?? '');
  const [pin, setPin] = useState('');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const applyMe = useCallback((m: VendorMe) => {
    setMe(m);
    setStallNumber(String(m.stall.number));
    setLatest((prev) => (m.latest && (!prev || Date.parse(m.latest.at) >= Date.parse(prev.at)) ? m.latest : prev));
    setPhase('in');
  }, []);
  /** A 401 means the sign-in form; any other failure shows `fallback` with a message. */
  const failLoad = useCallback((e: unknown, fallback: Phase) => {
    if (e instanceof ApiFailure && e.status === 401) {
      setPhase('out');
      return;
    }
    setPhase(fallback);
    setError(errorText(e));
  }, []);
  const load = useCallback((fallback: Phase): Promise<void> => vendorMe().then(applyMe, (e: unknown) => failLoad(e, fallback)), [applyMe, failLoad]);

  useEffect(() => {
    vendorMe().then(applyMe, (e: unknown) => failLoad(e, 'out'));
  }, [applyMe, failLoad]);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await vendorLogin(Number(stallNumber), pin);
      setPin('');
      await load('out');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const send = async (text: string, clearDraft: boolean) => {
    const trimmed = text.trim();
    if (trimmed === '' || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await vendorSend(trimmed);
      setSent((s) => [...s, res.message]);
      if (res.latest) setLatest(res.latest);
      if (clearDraft) setDraft('');
      await load('in');
    } catch (err) {
      if (err instanceof ApiFailure && err.status === 401) setPhase('out');
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await vendorLogout();
    } catch (err) {
      // Only a 401 is safe to ignore (the session is already gone). Otherwise the cookie may still be valid: stay signed in.
      if (!(err instanceof ApiFailure && err.status === 401)) {
        setError(errorText(err));
        setBusy(false);
        return;
      }
    }
    setBusy(false);
    setMe(null);
    setSent([]);
    setLatest(null);
    setDraft('');
    setError(null);
    setPhase('out');
  };

  const threadRef = useRef<HTMLUListElement>(null);
  const thread = me ? [...me.thread, ...sent.filter((m) => !me.thread.some((t) => t.id === m.id))] : [];
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread.length]);

  if (phase === 'loading') {
    return <main className="screen adm vendor" lang="vi"><p role="status">Đang mở…</p></main>;
  }

  if (phase === 'out' || !me) {
    return (
      <main className="screen adm vendor" lang="vi">
        <ScreenHeader title="Dành cho chủ quán" />
        <form className="vendor-signin" onSubmit={(e) => { void signIn(e); }}>
          <div className="adm-field">
            <label htmlFor="vendor-stall">Số quán</label>
            <input id="vendor-stall" className="adm-input" inputMode="numeric" autoComplete="off" value={stallNumber} onChange={(e) => setStallNumber(e.target.value)} />
          </div>
          <div className="adm-field">
            <label htmlFor="vendor-pin">Mã PIN</label>
            <input id="vendor-pin" className="adm-input" type="password" inputMode="numeric" autoComplete="one-time-code" value={pin} onChange={(e) => setPin(e.target.value)} />
          </div>
          {error && <p role="alert" className="vendor-error">{error}</p>}
          <Button type="submit" disabled={busy || stallNumber.trim() === '' || pin === ''}>Vào</Button>
          <p>Chưa có mã? Hỏi Hội.</p>
        </form>
      </main>
    );
  }

  const now = new Date(me.demoNow ?? me.serverNow);
  const line = statusLine('vi', displayStatus(me.stall, latest ?? undefined, now));
  const cannotSend = !online || busy;
  return (
    <main className="screen adm vendor" lang="vi">
      <div className="vendor-bar">
        <ScreenHeader title={`#${String(me.stall.number)} ${me.stall.name}`} />
        <Button variant="secondary" disabled={busy} onClick={() => { void signOut(); }}>Thoát</Button>
      </div>
      <section className="adm-seen">
        <h2 className="adm-seen__title">Khách đang thấy:</h2>
        <p>{line}</p>
      </section>
      <div role="log" aria-label="Tin nhắn trao đổi">
        <ul className="adm-thread" ref={threadRef}>
          {thread.map((m) => (
            <li key={m.id} className="vendor-pair">
              <p className="adm-msg adm-msg--vendor"><span>{m.text}</span><span className="adm-msg__time">{vnTime(new Date(m.at))}</span></p>
              <p className="adm-msg adm-msg--service"><span>{m.reply}</span><span className="adm-msg__time">{vnTime(new Date(m.at))}</span></p>
            </li>
          ))}
        </ul>
      </div>
      {!online && <p className="vendor-offline">Không có mạng. Tin nhắn chưa gửi được.</p>}
      {error && <p role="alert" className="vendor-error">{error}</p>}
      <div className="adm-quick">
        {QUICK.map((q) => (
          <div key={q.key} className="adm-quick__item">
            <Button variant="secondary" aria-describedby={`vendor-key-${q.key}`} disabled={cannotSend} onClick={() => { void send(q.key, false); }}>{q.key}</Button>
            <span id={`vendor-key-${q.key}`} className="adm-quick__caption">{q.caption}</span>
          </div>
        ))}
      </div>
      <form className="adm-compose" onSubmit={(e) => { e.preventDefault(); void send(draft, true); }}>
        <label htmlFor="vendor-msg" className="sr-only">Soạn tin nhắn</label>
        <input id="vendor-msg" className="adm-input" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" placeholder="Soạn tin nhắn" disabled={!online} />
        <Button type="submit" disabled={cannotSend}>Gửi</Button>
      </form>
    </main>
  );
}
