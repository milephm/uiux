import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { answerTourCheck, ApiFailure, vendorLogin, vendorLogout, vendorMe, vendorSend } from '../../api/client';
import { displayStatus, statusLine } from '../../domain/status';
import type { StatusUpdate } from '../../domain/types';
import { vnTime } from '../../domain/time';
import type { ThreadMessage, VendorMe } from '../../shared/api';
import { useOnline } from '../../state/useOnline';
import { Check, Hourglass, Megaphone, Moon, Pencil, Store, UsersRound, UtensilsCrossed, Utensils, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '../../ui/Button';
import { DishArt } from '../../ui/DishArt';
import { Photo } from '../../ui/Photo';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { VendorEdits } from './VendorEdits';

/** The three keys. Each has its own colour, icon and word, so a glance is enough, and no state relies on colour alone. */
const QUICK: { key: string; caption: string; hint: string; icon: LucideIcon; look: string }[] = [
  { key: '1', caption: 'Mở bán', hint: 'Quán đang bán bình thường', icon: Utensils, look: 'bg-ok-solid text-ok-solid-foreground' },
  { key: '2', caption: 'Hết hàng', hint: 'Đóng sớm hôm nay', icon: UtensilsCrossed, look: 'bg-primary text-primary-foreground' },
  { key: '3', caption: 'Nghỉ hôm nay', hint: 'Không mở cả ngày', icon: Moon, look: 'bg-ink text-ink-foreground' },
  { key: '4', caption: 'Còn ít', hint: 'Phần còn lại để cho khách quen', icon: Hourglass, look: 'bg-warn text-warn-foreground' },
];

const FIELD = 'outline-sun min-h-14 w-full rounded-[1.25rem] border-2 border-border bg-band px-4 text-2xl font-bold tracking-wide text-foreground aria-invalid:border-primary';
const SHELL = 'mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col gap-5 p-4 text-[max(18px,1rem)]';

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const errorText = (e: unknown): string => (e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);

type Phase = 'loading' | 'out' | 'in';

/** Where a message came from, when not this page: the vendor may also text from Zalo or a basic phone. */
const VIA: Partial<Record<ThreadMessage['channel'], string>> = { zalo: ' · qua Zalo', zalo_sim: ' · qua Zalo', sms: ' · qua SMS', sms_sim: ' · qua SMS' };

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
  const [messages, setMessages] = useState(false);
  const [answered, setAnswered] = useState<string | null>(null);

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

  // One tap answers the association's question about a tour group; the reply shows like a message's.
  const answer = async (id: string, yes: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await answerTourCheck(id, yes ? 'yes' : 'no');
      setAnswered(res.reply);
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
    return <main className={SHELL} lang="vi"><p role="status" className="m-auto text-muted-foreground">Đang mở…</p></main>;
  }

  if (phase === 'out' || !me) {
    return (
      <main className={SHELL} lang="vi">
        <div className="flex flex-col items-start gap-3 pt-6">
          <span className="grid size-16 place-items-center rounded-full bg-pop text-pop-foreground shadow-float" aria-hidden="true"><Store size={30} /></span>
          <ScreenHeader title="Dành cho chủ quán" />
          <p className="-mt-2 text-muted-foreground">Báo khách quán mở hay hết hàng, chỉ một chạm.</p>
        </div>
        <form className="flex flex-col gap-5" onSubmit={(e) => { void signIn(e); }}>
          <div className="flex flex-col gap-1.5 text-base font-bold">
            <label htmlFor="vendor-stall">Số quán</label>
            <input id="vendor-stall" className={FIELD} inputMode="numeric" autoComplete="off" value={stallNumber} onChange={(e) => setStallNumber(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5 text-base font-bold">
            <label htmlFor="vendor-pin">Mã PIN</label>
            <input id="vendor-pin" className={`${FIELD} tracking-[0.5em]`} type="password" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={pin} onChange={(e) => setPin(e.target.value)} />
            <span className="text-sm font-normal text-muted-foreground">6 số, Hội đưa cho cô chú.</span>
          </div>
          {error && <p role="alert" className="rounded-xl bg-danger-tint p-3 font-bold text-primary">{error}</p>}
          <Button type="submit" size="lg" className="min-h-14 text-xl" disabled={busy || stallNumber.trim() === '' || pin === ''}>Vào</Button>
        </form>
        <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4 text-base">
          <p>Chưa có mã? Hỏi Hội.</p>
          <p>Chưa có quán trên StreetBite? <Link to="/vendor/register" className="font-bold text-primary underline">Đăng ký</Link></p>
        </div>
      </main>
    );
  }

  const now = new Date(me.demoNow ?? me.serverNow);
  const shown = displayStatus(me.stall, latest ?? undefined, now);
  const line = statusLine('vi', shown);
  const cannotSend = !online || busy;
  const unconfirmed = (me.dishes ?? []).filter((d) => d.facts && d.facts.stallConfirmedOn === undefined).length;
  return (
    <main className={SHELL} lang="vi">
      <header className="pop-swoosh outline-sun -mx-4 -mt-4 flex flex-col gap-4 rounded-b-[2rem] px-5 pt-5 pb-6">
        <div className="flex items-start gap-3">
          <Photo photo={me.stall.photo} alt="" size="thumb" fallback={<DishArt art={me.stall.art} />} className="plate size-16 shrink-0 border-4" />
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold">{`Chào ${me.stall.ownerTerm}${me.stall.ownerName === undefined ? '' : ` ${me.stall.ownerName}`}`}</p>
            <h1 className="text-[1.75rem] leading-[1.1] font-black tracking-tight">Hôm nay quán thế nào?</h1>
            <p className="mt-1 text-sm font-semibold">{`#${String(me.stall.number)} ${me.stall.name}`}</p>
          </div>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => { void signOut(); }}>Thoát</Button>
        </div>
        <p className={`rounded-full bg-card px-4 py-2.5 text-base leading-tight font-extrabold ${shown.state === 'open' ? 'text-ok' : 'text-foreground'}`}>
          <span aria-hidden="true">● </span><span className="text-foreground">Khách đang thấy:</span> {line}
        </p>
      </header>
      <p className="-mb-2 text-lg font-bold text-muted-foreground">Bấm một nút. Xong.</p>
      {!online && <p className="outline-sun rounded-xl bg-band p-3 font-bold">Không có mạng. Tin nhắn chưa gửi được.</p>}
      {error && <p role="alert" className="font-bold text-primary">{error}</p>}
      {/* The three keys come first and fill the width: a vendor with busy hands only needs these. */}
      <div className="flex flex-col gap-3">
        {QUICK.map((q) => {
          const Icon = q.icon;
          return (
            <button key={q.key} type="button" aria-label={q.key} aria-describedby={`vendor-key-${q.key}`} disabled={cannotSend}
              onClick={() => { void send(q.key, false); }}
              className={`outline-sun flex min-h-24 items-center gap-4 rounded-[1.75rem] px-5 text-left ${q.look} shadow-float transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40`}>
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white/20 text-5xl leading-none font-black" aria-hidden="true">{q.key}</span>
              <span className="flex flex-1 flex-col">
                <span id={`vendor-key-${q.key}`} className="text-[1.75rem] leading-tight font-black">{q.caption}</span>
                <span className="text-sm font-bold">{q.hint}</span>
              </span>
              <Icon size={30} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {(me.checks ?? []).map((q) => (
        <section key={q.id} aria-labelledby={`check-${q.id}`} className="outline-sun flex flex-col gap-3 rounded-[1.75rem] bg-pop p-5 text-pop-foreground">
          <h2 id={`check-${q.id}`} className="flex items-center gap-2 text-xl leading-7 font-black">
            <UsersRound size={26} aria-hidden="true" />{`Đoàn ${String(q.groupSize)} khách, ngày ${q.date.slice(8, 10)}/${q.date.slice(5, 7)}`}
          </h2>
          <p className="text-lg leading-6 font-bold">{`Khoảng ${q.slot}. Quán tiếp được mà vẫn đủ phần cho khách quen không ạ?`}</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ok" size="lg" className="min-h-16 text-2xl" disabled={cannotSend} onClick={() => { void answer(q.id, true); }}><Check size={26} aria-hidden="true" />Có</Button>
            <Button variant="secondary" size="lg" className="min-h-16 text-2xl" disabled={cannotSend} onClick={() => { void answer(q.id, false); }}><X size={26} aria-hidden="true" />Không</Button>
          </div>
          <p className="text-sm font-semibold">Không chắc thì bấm Không. Hội sẽ sắp xếp quán khác.</p>
        </section>
      ))}
      {answered !== null && <p role="status" className="outline-sun rounded-[1.25rem] bg-ok-tint p-4 text-lg leading-6 font-bold">{answered}</p>}
      {(me.notices ?? []).length > 0 && (
        <section aria-labelledby="vendor-notices" className="flex flex-col gap-2">
          <h2 id="vendor-notices" className="flex items-center gap-2 text-lg font-extrabold"><Megaphone size={20} aria-hidden="true" />Tin từ Hội</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {(me.notices ?? []).slice(0, 3).map((n) => (
              <li key={n.id} className="outline-sun flex flex-col rounded-[1.25rem] bg-band px-4 py-3 text-base leading-6">
                <span>{n.text}</span>
                <span className="text-sm text-muted-foreground">{vnTime(new Date(n.createdAt))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!messages && sent.length > 0 && (
        <p role="status" className="outline-sun rounded-[1.25rem] bg-ok-tint p-4 text-lg leading-6 font-bold">{sent[sent.length - 1]?.reply}</p>
      )}
      <button type="button" aria-expanded={messages} onClick={() => setMessages((m) => !m)}
        className="outline-sun flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-[1.5rem] bg-band p-4 text-left text-foreground">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-card" aria-hidden="true"><Pencil size={22} /></span>
        <span className="flex min-w-0 flex-col">
          <strong className="text-lg leading-6 font-extrabold">Sửa giá, giờ bán, món</strong>
          <span className="text-sm text-muted-foreground">Giá và giờ: khách thấy ngay. Thành phần: Hội duyệt trước.</span>
          {unconfirmed > 0 && <span className="text-sm font-bold">{`${String(unconfirmed)} món chưa xác nhận thành phần`}</span>}
        </span>
      </button>
      {messages && (
        <>
        <VendorEdits me={me} disabled={cannotSend} reload={() => load('in')} />
        <h2 className="text-lg font-extrabold">Tin nhắn với Hội</h2>
        {(me.channels ?? []).length > 0 && (
          <p className="text-base">
            {`Nhắn từ ${me.channels?.map((ch) => (ch === 'zalo' ? 'Zalo của Hội' : 'tổng đài SMS của Hội')).join(' hoặc ') ?? ''} cũng được. Lần đầu, nhắn `}
            <strong>{`MA ${String(me.stall.number)} <mã PIN>`}</strong>
            {' để gắn số của bạn với quán.'}
          </p>
        )}
        <div role="log" aria-label="Tin nhắn trao đổi">
          <ul className="outline-sun m-0 flex max-h-[30vh] min-h-24 list-none flex-col gap-2 overflow-y-auto rounded-[1.5rem] bg-band p-3" ref={threadRef}>
            {thread.map((m) => (
              <li key={m.id} className="flex flex-col gap-2">
                <p className="outline-sun flex max-w-[90%] flex-col rounded-[1.25rem] px-4 py-2 text-lg leading-6 self-end bg-ok-tint"><span>{m.text}</span><span className="text-sm text-muted-foreground">{vnTime(new Date(m.at)) + (VIA[m.channel] ?? '')}</span></p>
                <p className="outline-sun flex max-w-[90%] flex-col rounded-[1.25rem] px-4 py-2 text-lg leading-6 self-start bg-card"><span>{m.reply}</span><span className="text-sm text-muted-foreground">{vnTime(new Date(m.at))}</span></p>
              </li>
            ))}
          </ul>
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(draft, true); }}>
          <label htmlFor="vendor-msg" className="sr-only">Soạn tin nhắn</label>
          <input id="vendor-msg" className="outline-sun min-h-12 min-w-0 flex-1 rounded-full border-2 border-border bg-card px-4 text-lg font-normal text-foreground" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" placeholder="Soạn tin nhắn" disabled={!online} />
          <Button type="submit" disabled={cannotSend}>Gửi</Button>
        </form>
        </>
      )}
    </main>
  );
}
