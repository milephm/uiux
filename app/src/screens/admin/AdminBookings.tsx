import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleHelp, CircleX } from 'lucide-react';
import { ApiFailure, askStalls } from '../../api/client';
import { seatsPerDay } from '../../domain/tour';
import type { BookingRequest } from '../../domain/types';
import type { TourCheck } from '../../shared/api';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { AdminShell } from './AdminShell';
import { pendingFirst } from './pendingFirst';

const OUTCOME = { confirmed: 'Đã xác nhận', declined: 'Đã từ chối' } as const;
const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const ANSWER = {
  yes: { Icon: CircleCheck, text: 'Tiếp được', tone: 'text-ok' },
  no: { Icon: CircleX, text: 'Không tiếp được', tone: 'text-primary' },
  waiting: { Icon: CircleHelp, text: 'Chờ trả lời', tone: 'text-muted-foreground' },
} as const;

export default function AdminBookings() {
  const bookings = useAdmin((s) => s.overview?.bookings);
  const checks = useAdmin((s) => s.overview?.tourChecks);
  const tour = useAdmin((s) => s.overview?.tour);
  const stalls = useAdmin((s) => s.overview?.stalls);
  const setBooking = useAdmin((s) => s.setBooking);
  const refresh = useAdmin((s) => s.refresh);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!bookings || !tour) return null;
  const items = pendingFirst(bookings);
  const hasPending = items.some((b) => b.status === 'pending');
  // Places held on each date: pending and confirmed requests together, as visitors see them.
  const held = (date: string) => bookings.filter((b) => b.date === date && b.status !== 'declined').reduce((n, b) => n + b.groupSize, 0);
  const stallName = (id: string) => { const s = stalls?.find((x) => x.id === id); return s ? `#${String(s.number)} ${s.name}` : id; };
  const checksOf = (id: string): TourCheck[] => (checks ?? []).filter((c) => c.bookingId === id);

  const run = async (id: string, call: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await call();
    } catch (e) {
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
    } finally {
      setBusyId(null);
    }
  };
  const resolve = (id: string, status: BookingRequest['status']) => run(id, () => setBooking(id, status));
  const ask = (id: string) => run(id, async () => { await askStalls(id); await refresh(); });

  return (
    <AdminShell title="Yêu cầu đặt tour" actions={<Link to="/admin/tour" className="font-bold text-primary underline underline-offset-4">Sửa tour</Link>}>
      <p className="text-muted-foreground">
        {`Tour ${tour.startTime}, ${String(tour.minGroup)}–${String(tour.maxGroup)} người, ${String(seatsPerDay(tour))} chỗ mỗi ngày. `}
        Trước khi xác nhận, hỏi các quán trong lộ trình xem còn đủ phần cho khách quen không.
      </p>
      {error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      {!hasPending && <p className="text-muted-foreground">Không có mục nào đang chờ.</p>}
      <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
        {items.map((b) => {
          const asked = checksOf(b.id);
          const refused = asked.some((c) => c.answer === 'no');
          const waiting = asked.some((c) => c.answer === null);
          return (
            <li key={b.id} className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-card p-4">
              <p className="font-bold">{formatDate('vi', b.date)} · {b.slot} · {b.groupSize} người</p>
              <p className="text-sm text-muted-foreground">{`Ngày này đã giữ ${String(held(b.date))}/${String(seatsPerDay(tour))} chỗ.`}</p>
              <p>{b.contactName} · {b.contact}</p>
              {b.dietNote !== '' && <p className="text-sm text-muted-foreground">Ghi chú về ăn uống: {b.dietNote}</p>}
              {asked.length > 0 && (
                <ul aria-label="Các quán trả lời" className="m-0 flex list-none flex-col gap-1 rounded-xl bg-band p-3">
                  {asked.map((c) => {
                    const look = ANSWER[c.answer ?? 'waiting'];
                    return (
                      <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                        <span>{stallName(c.stallId)}</span>
                        <span className={`inline-flex items-center gap-1 font-bold ${look.tone}`}><look.Icon size={16} aria-hidden="true" />{look.text}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {b.status === 'pending' ? (
                <>
                  {refused && <p className="text-sm font-bold text-primary">Có quán không tiếp được: đổi lộ trình hoặc từ chối.</p>}
                  {!refused && waiting && <p className="text-sm text-muted-foreground">Còn quán chưa trả lời.</p>}
                  <div className="flex flex-wrap gap-2">
                    {tour.stops.length > 0 && asked.length < tour.stops.length && (
                      <Button variant="secondary" disabled={busyId === b.id} onClick={() => { void ask(b.id); }}>Hỏi các quán</Button>
                    )}
                    <Button variant="ok" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'confirmed'); }}>Xác nhận</Button>
                    <Button variant="danger-outline" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'declined'); }}>Từ chối</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Xác nhận hoặc từ chối sẽ báo cho các quán và cho khách (tin giả lập).</p>
                </>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <p className={`font-bold ${b.status === 'declined' ? 'text-muted-foreground' : 'text-ok'}`}>{OUTCOME[b.status]}</p>
                  <Button variant="secondary" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'pending'); }}>Hoàn tác</Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </AdminShell>
  );
}
