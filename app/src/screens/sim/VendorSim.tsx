import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { FIXTURES } from '../../fixtures';
import { fixtureStall } from '../../fixtures/lookup';
import { displayStatus, latestUpdate, statusLine } from '../../domain/status';
import { vnTime } from '../../domain/time';
import { useService } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';
import '../admin/admin.css';

interface Msg { from: 'vendor' | 'service'; text: string; at: string }

const STALLS = FIXTURES.stalls;

const QUICK = [
  { key: '1', caption: 'Mở hàng' },
  { key: '2', caption: 'Hết hàng' },
  { key: '3', caption: 'Nghỉ' },
];

export default function VendorSim() {
  const now = useNow();
  const receiveMessage = useService((s) => s.receiveMessage);
  const updates = useService((s) => s.updates);
  const [stallId, setStallId] = useState('s01');
  const [thread, setThread] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');

  const send = (text: string) => {
    const trimmed = text.trim();
    if (trimmed === '') return;
    const reply = receiveMessage(stallId, trimmed, now);
    const at = vnTime(now);
    setThread((t) => [...t, { from: 'vendor', text: trimmed, at }, { from: 'service', text: reply, at }]);
  };
  // Keep the newest reply in view inside the thread, so the field below never moves off screen.
  const threadRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
    setDraft('');
  };

  const stall = fixtureStall(stallId) ?? STALLS[0]!;
  const line = statusLine('vi', displayStatus(stall, latestUpdate(updates, stall.id), now));

  return (
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Giả lập tin nhắn chủ quán" back backLabel="Quay lại" />
      <div className="adm-field">
        <label htmlFor="sim-stall">Quán</label>
        <select
          id="sim-stall"
          className="adm-input"
          value={stallId}
          onChange={(e) => { setStallId(e.target.value); setThread([]); }}
        >
          {STALLS.map((s) => <option key={s.id} value={s.id}>#{s.number} {s.name}</option>)}
        </select>
      </div>
      <div role="log" aria-label="Tin nhắn trao đổi">
        <ul className="adm-thread" ref={threadRef}>
          {thread.map((m, i) => (
            <li key={i} className={`adm-msg adm-msg--${m.from}`}>
              <span>{m.text}</span>
              <span className="adm-msg__time">{m.at}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="adm-quick">
        {QUICK.map((q) => (
          <div key={q.key} className="adm-quick__item">
            <Button variant="secondary" aria-describedby={`sim-key-${q.key}`} onClick={() => send(q.key)}>{q.key}</Button>
            <span id={`sim-key-${q.key}`} className="adm-quick__caption">{q.caption}</span>
          </div>
        ))}
      </div>
      <form className="adm-compose" onSubmit={submit}>
        <label htmlFor="sim-msg" className="sr-only">Tin nhắn</label>
        <input id="sim-msg" className="adm-input" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" placeholder="Soạn tin nhắn" />
        <Button type="submit">Gửi</Button>
      </form>
      <section className="adm-seen">
        <h2 className="adm-seen__title">Khách đang thấy:</h2>
        <p className="adm-item__title">{stall.name}</p>
        <p>{line}</p>
      </section>
    </main>
  );
}
