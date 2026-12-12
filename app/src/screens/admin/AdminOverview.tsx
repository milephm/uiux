import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { askVendor } from '../../api/client';
import { platePhoto } from '../../domain/catalog';
import { vnDate, vnMinutes, vnTime } from '../../domain/time';
import type { Dashboard } from '../../domain/dashboard';
import type { AdminOverview as Overview } from '../../shared/api';
import { SOURCE_LABEL } from './correctionSource';
import { useAdmin, useAdminNow } from '../../state/admin';
import { ButtonLink } from '../../ui/ButtonLink';
import { DishArt } from '../../ui/DishArt';
import { Photo } from '../../ui/Photo';
import { ageText, editorOf } from './adminFormat';
import { AdminShell } from './AdminShell';
import { cn } from '@/lib/utils';

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const STATUS: Record<Dashboard['freshness'][number]['status'], string> = {
  unconfirmed: '○ Thường mở · chưa xác nhận', open: '● Đang mở', few_left: '● Còn ít (để cho khách quen)', sold_out: '● Hết hàng', closed: '● Nghỉ',
};
const SHOWN = 5;
const DIET_MAX = 60;
const CARD = 'rounded-[1.5rem] bg-card p-5';

const weekdayOf = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getUTCDay();
const dayMonth = (ymd: string) => `${String(Number(ymd.slice(8)))}/${String(Number(ymd.slice(5, 7)))}`;
const partOfDay = (now: Date) => {
  const minutes = vnMinutes(now);
  return minutes < 11 * 60 ? 'Sáng nay' : minutes < 14 * 60 ? 'Trưa nay' : minutes < 18 * 60 ? 'Chiều nay' : 'Tối nay';
};

/** When a message came in: the time today, "hôm qua" yesterday, otherwise the day and month. */
function sentText(iso: string, now: Date): string {
  const day = vnDate(new Date(iso));
  const today = vnDate(now);
  if (day === today) return vnTime(new Date(iso));
  if (day === vnDate(new Date(now.getTime() - 86_400_000))) return 'hôm qua';
  return dayMonth(day);
}

function Tile({ title, value, note, tone }: { title: string; value: number; note: string; tone: 'ok' | 'plain' | 'ink' }) {
  return (
    <div data-tile
      className={cn('flex flex-col gap-1 rounded-[1.5rem] p-5',
        tone === 'ok' && 'bg-ok-solid text-ok-solid-foreground', tone === 'plain' && 'bg-card text-foreground', tone === 'ink' && 'bg-ink text-ink-foreground')}>
      <span className="text-sm font-bold">{title}</span>
      <span className="text-4xl leading-10 font-black tracking-tight">{value}</span>
      <span className="text-xs font-semibold opacity-85">{note}</span>
    </div>
  );
}

function Section({ id, title, aside, children, className }: { id: string; title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn(CARD, className)}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-xl leading-6 font-black tracking-tight">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** The first page of the back office: what visitors can rely on this morning, and what is waiting for a decision. */
export default function AdminOverview() {
  const overview = useAdmin((s) => s.overview);
  const setCorrection = useAdmin((s) => s.setCorrection);
  const now = useAdminNow();
  const [asked, setAsked] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!overview) return null;
  const o: Overview = overview;

  const listed = o.stalls.filter((s) => s.listed).length;
  const today = vnDate(now);
  const pending = o.corrections.filter((c) => c.status === 'pending');
  const requests = o.bookings.filter((b) => b.status === 'pending');
  const stall = (id: string) => o.stalls.find((s) => s.id === id);
  const rows = o.dashboard.freshness.slice(0, SHOWN);

  const ask = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await askVendor(id);
      setAsked((a) => [...a, id]);
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(null);
    }
  };
  const skip = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await setCorrection(id, 'rejected');
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(null);
    }
  };

  return (
    <AdminShell title={`${partOfDay(now)}, ${String(listed)} quán`} eyebrow={`${WEEKDAY[weekdayOf(today)] ?? ''}, ${dayMonth(today)} · ${vnTime(now)}`}
      actions={<ButtonLink to="/admin/stalls/new">+ Thêm quán</ButtonLink>}>
      {error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      <div className="grid grid-cols-2 gap-3 min-[1100px]:grid-cols-4">
        <Tile title="Đã xác nhận mở" value={o.dashboard.confirmedOpen} note="trong 3 giờ qua" tone="ok" />
        <Tile title="Chưa xác nhận" value={o.dashboard.unconfirmed} note="khách thấy “thường mở”" tone="plain" />
        <Tile title="Nghỉ / hết hàng" value={o.dashboard.closed} note="hôm nay" tone="plain" />
        <Tile title="Lượt xem thẻ gọi món" value={o.dashboard.cardViews.total} note="tuần này" tone="ink" />
      </div>

      <div className="grid items-start gap-4 min-[1100px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {rows.length > 0 && (
          <Section id="fresh-title" title="Độ mới thông tin" aside={<span className="text-xs font-semibold text-muted-foreground">Cũ nhất lên đầu</span>}>
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th scope="col" className="pb-2 font-bold">Quán</th>
                  <th scope="col" className="pb-2 font-bold">Trạng thái khách thấy</th>
                  <th scope="col" className="pb-2 font-bold">Cập nhật</th>
                  <th scope="col" className="pb-2"><span className="sr-only">Việc cần làm</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const s = stall(r.stallId);
                  return (
                    <tr key={r.stallId} className="border-t border-border">
                      <td className="py-2 pr-3">
                        <span className="flex items-center gap-3">
                          {s && <Photo photo={platePhoto(s, o.dishes.filter((d) => d.stallId === s.id))} alt="" size="thumb" fallback={<DishArt art={s.art} />} className="size-10 shrink-0 rounded-full" />}
                          <span lang="vi" className="font-extrabold">{s?.name ?? r.stallId}</span>
                        </span>
                      </td>
                      <td className={cn('py-2 pr-3 font-bold', r.status === 'open' ? 'text-ok' : 'text-foreground')}>{STATUS[r.status]}</td>
                      <td className="py-2 pr-3 font-semibold text-muted-foreground">{r.at === null ? '—' : ageText(r.at, now)}</td>
                      <td className="py-2 text-right">
                        {r.status !== 'unconfirmed' ? (
                          <Link to={`/admin/stalls/${encodeURIComponent(r.stallId)}`} className="inline-flex min-h-11 items-center font-extrabold text-foreground underline underline-offset-4">Xem</Link>
                        ) : asked.includes(r.stallId) ? (
                          <span className="font-semibold text-ok">Đã nhắn</span>
                        ) : (
                          <button type="button" disabled={busy === r.stallId} onClick={() => { void ask(r.stallId); }}
                            className="inline-flex min-h-11 cursor-pointer items-center font-extrabold text-foreground underline underline-offset-4 disabled:opacity-50">Gọi hỏi</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Section>
        )}

        <div className="flex flex-col gap-4">
          <Section id="fix-title" title={`Góp ý chờ duyệt · ${String(pending.length)}`}>
            {pending.length === 0 ? <p className="text-sm text-muted-foreground">Không có góp ý nào chờ duyệt.</p> : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {pending.slice(0, 3).map((c) => (
                  <li key={c.id} className="rounded-[1.25rem] border-2 border-border p-4">
                    <p className="font-extrabold">{`${stall(c.stallId)?.name ?? c.stallId}: ${c.text}`}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{`${SOURCE_LABEL[c.source]} gửi · ${sentText(c.createdAt, now)}`}</p>
                    <div className="mt-3 flex gap-2">
                      <ButtonLink to={editorOf(c)} size="sm" variant="ok">Duyệt</ButtonLink>
                      <button type="button" disabled={busy === c.id} onClick={() => { void skip(c.id); }}
                        className="outline-sun min-h-11 cursor-pointer rounded-full border-2 border-border px-5 text-sm font-extrabold disabled:opacity-50">Bỏ qua</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <section aria-labelledby="tour-title" className="rounded-[1.5rem] bg-pop p-5 text-pop-foreground">
            <h2 id="tour-title" className="mb-3 text-xl leading-6 font-black tracking-tight">{`Yêu cầu tour · ${String(requests.length)} mới`}</h2>
            {requests.length === 0 ? <p className="text-sm">Chưa có yêu cầu tour mới.</p> : (
              <ul className="m-0 flex list-none flex-col gap-1 p-0 font-semibold">
                {requests.slice(0, 3).map((b) => {
                  const diet = b.dietNote.length > DIET_MAX ? `${b.dietNote.slice(0, DIET_MAX - 1)}…` : b.dietNote;
                  return <li key={b.id}>{`${WEEKDAY_SHORT[weekdayOf(b.date)] ?? ''} ${dayMonth(b.date)} · ${String(b.groupSize)} khách${diet === '' ? '' : ` · ${diet}`}`}</li>;
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
