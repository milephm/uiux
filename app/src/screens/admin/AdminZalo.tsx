import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiFailure, zaloSimSend } from '../../api/client';
import { displayStatus, latestUpdate, statusLine } from '../../domain/status';
import { unaccent } from '../../domain/text';
import { vnTime } from '../../domain/time';
import { useAdmin, useAdminNow } from '../../state/admin';
import { Button } from '../../ui/Button';
import { AdminShell } from './AdminShell';

/** A sender id the real Zalo or SMS webhook gave (see server/routes/hooks.ts). */
const isRealSender = (recipient: string): boolean => recipient.startsWith('zalo:') || recipient.startsWith('sms:');
const GENERIC_ERROR = 'Chưa gửi được. Thử lại sau.';
const QUICK = [
  { key: '1', caption: 'Mở hàng' },
  { key: '2', caption: 'Hết hàng' },
  { key: '3', caption: 'Nghỉ' },
  { key: '4', caption: 'Còn ít' },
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
  // Zalo for a smartphone; SMS for a basic phone (FR-30). Both are played here: nothing really leaves the server.
  const [channel, setChannel] = useState<'zalo' | 'sms'>('zalo');
  const sms = channel === 'sms';

  const stall = stalls.find((s) => s.id === chosen) ?? stalls[0];
  const stallId = stall?.id;
  // Both sides of each exchange: what the vendor typed, then the service's reply, oldest first.
  const thread = (overview?.threads ?? [])
    .filter((m) => m.stallId === stallId && m.channel === (sms ? 'sms_sim' : 'zalo_sim'))
    .sort((a, b) => a.at.localeCompare(b.at));
  const association = (overview?.outbox ?? [])
    .filter((m) => m.recipient === 'association')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // What the association sent this vendor (questions about tour groups, decisions), shown in the thread at its time.
  // The service's automatic replies are queued to the same Zalo id; they are already in the thread, so leave them out.
  const isReply = (o: { text: string; createdAt: string }) => thread.some((m) => m.reply === o.text && m.at === o.createdAt);
  const toVendor = (overview?.outbox ?? [])
    .filter((m) => !sms && stallId !== undefined && m.recipient === `zalo-sim-${stallId}` && !isReply(m));
  const bubbles = [
    ...thread.flatMap((m) => [
      { key: `${m.id}-v`, at: m.at, text: m.text, from: 'vendor' as const },
      { key: `${m.id}-s`, at: m.at, text: sms ? unaccent(m.reply) : m.reply, from: 'service' as const },
    ]),
    ...toVendor.map((m) => ({ key: m.id, at: m.createdAt, text: m.text, from: 'association' as const })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  // Texts and e-mails to visitors and to vendors who asked to be listed: simulated, nothing is really sent.
  const toPeople = (overview?.outbox ?? [])
    .filter((m) => (m.channel === 'sms' && !m.recipient.startsWith('sms-sim-') && !isRealSender(m.recipient)) || m.channel === 'email')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // The real channels (Zalo OA, SMS gateway; off until their secrets are set): every reply the service sent, newest
  // first, with what the vendor wrote when it was a message for a stall (a sender not yet linked has no stall). The
  // reply's id starts with its message's.
  const realThreads = (overview?.threads ?? []).filter((m) => m.channel === 'zalo' || m.channel === 'sms');
  const real = (overview?.outbox ?? [])
    .filter((m) => isRealSender(m.recipient))
    .map((o) => {
      const said = realThreads.find((m) => o.id.startsWith(`${m.id}>`));
      return { ...o, said, stall: said && stalls.find((s) => s.id === said.stallId) };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Keep the newest reply in view inside the thread, so the field below never moves off screen.
  const threadRef = useRef<HTMLUListElement>(null);
  const shown = bubbles.length;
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
      await zaloSimSend(stallId, trimmed, channel);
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
    <AdminShell title="Zalo, SMS (giả lập)">
      <section className="flex flex-col gap-3" aria-labelledby="zalo-vendor">
        <h2 id="zalo-vendor">Chủ quán nhắn Hội</h2>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-sm font-semibold">Chủ quán nhắn bằng</legend>
          <div className="flex gap-2">
            {([['zalo', 'Zalo (điện thoại thông minh)'], ['sms', 'SMS (điện thoại cơ bản)']] as const).map(([value, label]) => (
              <label key={value} className={`outline-sun flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border-2 px-3 text-center text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-ring ${channel === value ? 'border-foreground bg-foreground text-background' : 'border-border bg-card'}`}>
                <input type="radio" name="zalo-channel" value={value} checked={channel === value} onChange={() => { setChannel(value); setError(null); }} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          {sms && <p className="text-sm text-muted-foreground">Bản thật: chủ quán nhắn tới tổng đài SMS của Hội. Ở đây chỉ giả lập; câu trả lời gửi không dấu để máy nào cũng đọc được.</p>}
        </fieldset>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor="zalo-stall">Quán</label>
          <select id="zalo-stall" className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" value={stallId ?? ''} onChange={(e) => { setChosen(e.target.value); setError(null); }}>
            {stalls.map((s) => <option key={s.id} value={s.id}>#{s.number} {s.name}</option>)}
          </select>
        </div>
        <div role="log" aria-label="Tin nhắn trao đổi">
          <ul className="outline-sun m-0 flex max-h-[38vh] min-h-30 list-none flex-col gap-2 overflow-y-auto rounded-2xl border border-border bg-background p-3" ref={threadRef}>
            {bubbles.map((m) => (
              <li key={m.key} className={`outline-sun flex max-w-[90%] flex-col rounded-xl border border-border px-3 py-2 text-lg leading-6 ${m.from === 'vendor' ? 'self-end bg-ok-tint' : 'self-start bg-card'}`}>
                {m.from === 'association' && <span className="text-sm font-bold text-muted-foreground">Hội nhắn</span>}
                <span>{m.text}</span>
                <span className="text-sm text-muted-foreground">{vnTime(new Date(m.at))}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex gap-3">
          {QUICK.map((q) => (
            <div key={q.key} className="flex flex-1 flex-col items-stretch gap-1 text-center">
              <Button variant="secondary" aria-describedby={`zalo-key-${q.key}`} disabled={busy} onClick={() => { void send(q.key); }}>{q.key}</Button>
              <span id={`zalo-key-${q.key}`} className="text-base text-muted-foreground">{q.caption}</span>
            </div>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={submit}>
          <label htmlFor="zalo-msg" className="sr-only">Tin nhắn</label>
          <input id="zalo-msg" className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" placeholder="Soạn tin nhắn" />
          <Button type="submit" disabled={busy}>Gửi</Button>
        </form>
        {error !== null && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
        {stall && (
          <section className="outline-sun rounded-2xl bg-danger-tint p-4">
            <h3 className="text-lg font-extrabold">Khách đang thấy:</h3>
            <p className="font-bold">{stall.name}</p>
            <p>{line}</p>
          </section>
        )}
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="zalo-people">
        <h2 id="zalo-people">Tin gửi khách và người đăng ký (SMS, email giả lập)</h2>
        {toPeople.length === 0 ? (
          <p>Chưa có tin nào.</p>
        ) : (
          <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
            {toPeople.map((m) => (
              <li key={m.id} className="outline-sun flex flex-col rounded-xl border border-border bg-card px-3 py-2 text-base leading-6">
                <span className="text-sm font-bold text-muted-foreground">{`${m.channel === 'sms' ? 'SMS' : 'Email'} tới ${m.recipient}`}</span>
                <span className="[overflow-wrap:anywhere]">{m.text}</span>
                <span className="text-sm text-muted-foreground">{vnTime(new Date(m.createdAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="zalo-real">
        <h2 id="zalo-real">Tin thật qua Zalo OA và SMS</h2>
        {real.length === 0 ? (
          <p>Chưa có tin thật nào. Khi Hội cấu hình Zalo OA và cổng SMS, chủ quán nhắn thật sẽ hiện ở đây.</p>
        ) : (
          <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
            {real.map((m) => (
              <li key={m.id} className="outline-sun flex flex-col gap-1 rounded-xl border border-border bg-card px-3 py-2 text-base leading-6">
                <span className="text-sm font-bold text-muted-foreground">
                  {`${m.channel === 'sms' ? 'SMS' : 'Zalo'} ${m.recipient.slice(m.recipient.indexOf(':') + 1)}`}
                  {m.stall && ` · quán #${m.stall.number} ${m.stall.name}`}
                </span>
                {m.said && <span className="[overflow-wrap:anywhere]">{`Chủ quán: ${m.said.text}`}</span>}
                <span className="[overflow-wrap:anywhere]">{`Trả lời: ${m.text}`}</span>
                <span className="text-sm text-muted-foreground">{vnTime(new Date(m.createdAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="zalo-oa">
        <h2 id="zalo-oa">Zalo của Hội</h2>
        {association.length === 0 ? (
          <p>Chưa có tin nào.</p>
        ) : (
          <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
            {association.map((m) => (
              <li key={m.id} className="outline-sun flex max-w-[90%] flex-col rounded-xl border border-border px-3 py-2 text-lg leading-6 self-start bg-card">
                <span>{m.text}</span>
                <span className="text-sm text-muted-foreground">{vnTime(new Date(m.createdAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
