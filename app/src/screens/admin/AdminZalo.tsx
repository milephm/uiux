import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiFailure, zaloSimSend } from '../../api/client';
import { displayStatus, latestUpdate, statusLine } from '../../domain/status';
import { vnTime } from '../../domain/time';
import { useAdmin, useAdminNow } from '../../state/admin';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { AdminNav } from './AdminNav';
import './admin.css';

const GENERIC_ERROR = 'Chưa gửi được. Thử lại sau.';
const QUICK = [
  { key: '1', caption: 'Mở hàng' },
  { key: '2', caption: 'Hết hàng' },
  { key: '3', caption: 'Nghỉ' },
];

export default function AdminZalo() {
  const now = useAdminNow();
  const overview = useAdmin((s) => s.overview);
  const refresh = useAdmin((s) => s.refresh);
  const stalls = overview?.stalls ?? [];
  const [chosen, setChosen] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stall = stalls.find((s) => s.id === chosen) ?? stalls[0];
  const stallId = stall?.id;
  // Both sides of each exchange: what the vendor typed, then the service's reply, oldest first.
  const thread = (overview?.threads ?? [])
    .filter((m) => m.stallId === stallId && m.channel === 'zalo_sim')
    .sort((a, b) => a.at.localeCompare(b.at));
  const association = (overview?.outbox ?? [])
    .filter((m) => m.recipient === 'association')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Keep the newest reply in view inside the thread, so the field below never moves off screen.
  const threadRef = useRef<HTMLUListElement>(null);
  const shown = thread.length;
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [shown]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed === '' || stallId === undefined || busy) return;
    setBusy(true);
    setError(null);
    try {
      await zaloSimSend(stallId, trimmed);
      setDraft('');
    } catch (e) {
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
    await refresh(); // brings the thread, "Khách đang thấy:" and the outbox up to date; a lost session signs out
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  const line = stall && statusLine('vi', displayStatus(stall, latestUpdate(overview?.latestUpdates ?? [], stall.id), now));

  return (
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Zalo (giả lập)" back backLabel="Quay lại" />
      <AdminNav />
      <section className="adm-section" aria-labelledby="zalo-vendor">
        <h2 id="zalo-vendor">Chủ quán nhắn Hội</h2>
        <div className="adm-field">
          <label htmlFor="zalo-stall">Quán</label>
          <select id="zalo-stall" className="adm-input" value={stallId ?? ''} onChange={(e) => { setChosen(e.target.value); setError(null); }}>
            {stalls.map((s) => <option key={s.id} value={s.id}>#{s.number} {s.name}</option>)}
          </select>
        </div>
        <div role="log" aria-label="Tin nhắn trao đổi">
          <ul className="adm-thread" ref={threadRef}>
            {thread.flatMap((m) => [
              <li key={`${m.id}-v`} className="adm-msg adm-msg--vendor">
                <span>{m.text}</span>
                <span className="adm-msg__time">{vnTime(new Date(m.at))}</span>
              </li>,
              <li key={`${m.id}-s`} className="adm-msg adm-msg--service">
                <span>{m.reply}</span>
                <span className="adm-msg__time">{vnTime(new Date(m.at))}</span>
              </li>,
            ])}
          </ul>
        </div>
        <div className="adm-quick">
          {QUICK.map((q) => (
            <div key={q.key} className="adm-quick__item">
              <Button variant="secondary" aria-describedby={`zalo-key-${q.key}`} disabled={busy} onClick={() => { void send(q.key); }}>{q.key}</Button>
              <span id={`zalo-key-${q.key}`} className="adm-quick__caption">{q.caption}</span>
            </div>
          ))}
        </div>
        <form className="adm-compose" onSubmit={submit}>
          <label htmlFor="zalo-msg" className="sr-only">Tin nhắn</label>
          <input id="zalo-msg" className="adm-input" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" placeholder="Soạn tin nhắn" />
          <Button type="submit" disabled={busy}>Gửi</Button>
        </form>
        {error !== null && <p role="alert" className="adm-error">{error}</p>}
        {stall && (
          <section className="adm-seen">
            <h3 className="adm-seen__title">Khách đang thấy:</h3>
            <p className="adm-item__title">{stall.name}</p>
            <p>{line}</p>
          </section>
        )}
      </section>
      <section className="adm-section" aria-labelledby="zalo-oa">
        <h2 id="zalo-oa">Zalo của Hội</h2>
        {association.length === 0 ? (
          <p>Chưa có tin nào.</p>
        ) : (
          <ul className="adm-list">
            {association.map((m) => (
              <li key={m.id} className="adm-msg adm-msg--service">
                <span>{m.text}</span>
                <span className="adm-msg__time">{vnTime(new Date(m.createdAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
