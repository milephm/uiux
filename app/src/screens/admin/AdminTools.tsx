import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiFailure, resetDemoData, setDemoClock } from '../../api/client';
import { vnDate, vnTime } from '../../domain/time';
import { useAdmin, useIsManager } from '../../state/admin';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { AdminAccounts } from './AdminAccounts';
import { AdminShell } from './AdminShell';

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const CONFIRM_RESET = 'Xoá mọi trạng thái, tin nhắn, góp ý yêu cầu tour và đăng ký quán, và đưa dữ liệu quán về ban đầu. Tiếp tục?';

/** A `datetime-local` value reads as Vietnam time (UTC+7, no daylight saving). Null when it is empty or not a date. */
function fieldToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const at = new Date(`${value}:00+07:00`);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}
const isoToField = (iso: string): string => `${vnDate(new Date(iso))}T${vnTime(new Date(iso))}`;
const isoToLine = (iso: string): string => {
  const [y, m, d] = vnDate(new Date(iso)).split('-');
  return `${vnTime(new Date(iso))} ${d}/${m}/${y}`;
};

export default function AdminTools() {
  const demoNow = useAdmin((s) => s.overview?.demoNow ?? null);
  const manager = useIsManager();
  const registrations = useAdmin((s) => s.overview?.registrations.filter((r) => r.status === 'pending').length ?? 0);
  const refresh = useAdmin((s) => s.refresh);
  // What was typed; until then the field shows the clock the server holds.
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [done, setDone] = useState(false);
  const value = typed ?? (demoNow === null ? '' : isoToField(demoNow));

  /** Runs one call, then reads the overview again (which also signs out a lost session). */
  const run = async (call: () => Promise<unknown>, onDone?: () => void) => {
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await call();
      setTyped(null);
      onDone?.();
    } catch (e) {
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
    await refresh();
  };

  const setClock = () => {
    const iso = fieldToIso(value);
    if (iso === null) {
      setError('Chọn ngày và giờ trước.');
      return;
    }
    void run(() => setDemoClock(iso));
  };
  const reset = () => {
    setAsking(false);
    void run(resetDemoData, () => { setDone(true); });
  };

  return (
    <AdminShell title="Cài đặt">
      <section className="flex flex-col gap-3" aria-labelledby="tools-pages">
        <h2 id="tools-pages">Trang khác</h2>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          <li><Link to="/admin/registrations" className="outline-sun flex min-h-11 items-center justify-between gap-2 rounded-[1.5rem] bg-card p-3 font-bold text-foreground no-underline">Đăng ký quán{registrations > 0 ? ` (${String(registrations)} chờ)` : ''}</Link></li>
          <li><Link to="/admin/log" className="outline-sun flex min-h-11 items-center justify-between gap-2 rounded-[1.5rem] bg-card p-3 font-bold text-foreground no-underline">Nhật ký thay đổi</Link></li>
          <li><Link to="/admin/zalo" className="outline-sun flex min-h-11 items-center justify-between gap-2 rounded-[1.5rem] bg-card p-3 font-bold text-foreground no-underline">Zalo, SMS (giả lập)</Link></li>
        </ul>
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="tools-clock">
        <h2 id="tools-clock">Đồng hồ</h2>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor="tools-now">Đồng hồ trình diễn (giờ Việt Nam)</label>
          <input id="tools-now" type="datetime-local" className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" value={value} onChange={(e) => { setTyped(e.target.value); setError(null); }} />
          <span className="text-sm font-normal text-muted-foreground">Áp dụng cho mọi máy đang mở StreetBite.</span>
        </div>
        <p>{demoNow === null ? 'Đang dùng giờ thật.' : `Đang đặt: ${isoToLine(demoNow)}.`}</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={setClock}>Đặt giờ</Button>
          <Button variant="secondary" disabled={busy} onClick={() => { void run(() => setDemoClock(null)); }}>Dùng giờ thật</Button>
        </div>
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="tools-reset">
        <h2 id="tools-reset">Dữ liệu mẫu</h2>
        <Button variant="secondary" disabled={busy || !manager} onClick={() => { setAsking(true); }}>Đặt lại dữ liệu mẫu</Button>
        {!manager && <p className="text-sm text-muted-foreground">Chỉ tài khoản quản lý đặt lại được.</p>}
        {done && <p role="status">Đã đặt lại dữ liệu mẫu.</p>}
      </section>
      <AdminAccounts />
      {error !== null && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      <Sheet open={asking} onClose={() => { setAsking(false); }} title={CONFIRM_RESET}>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={reset}>Đặt lại</Button>
          <Button variant="secondary" onClick={() => { setAsking(false); }}>Không</Button>
        </div>
      </Sheet>
    </AdminShell>
  );
}
