import { useState } from 'react';
import { ApiFailure } from '../../api/client';
import type { BookingRequest } from '../../domain/types';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { AdminShell } from './AdminShell';
import { pendingFirst } from './pendingFirst';

const OUTCOME = { confirmed: 'Đã xác nhận', declined: 'Đã từ chối' } as const;
const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';

export default function AdminBookings() {
  const bookings = useAdmin((s) => s.overview?.bookings);
  const setBooking = useAdmin((s) => s.setBooking);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!bookings) return null;
  const items = pendingFirst(bookings);
  const hasPending = items.some((b) => b.status === 'pending');

  const resolve = async (id: string, status: BookingRequest['status']) => {
    setBusyId(id);
    setError(null);
    try {
      await setBooking(id, status);
    } catch (e) {
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell title="Yêu cầu đặt tour">
      {error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      {!hasPending && <p className="text-muted-foreground">Không có mục nào đang chờ.</p>}
      <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
        {items.map((b) => (
          <li key={b.id} className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-card p-4">
            <p className="font-bold">{formatDate('vi', b.date)} · {b.slot} · {b.groupSize} người</p>
            <p>{b.contactName} · {b.contact}</p>
            {b.dietNote !== '' && <p className="text-sm text-muted-foreground">Ghi chú về ăn uống: {b.dietNote}</p>}
            {b.status === 'pending' ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="ok" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'confirmed'); }}>Xác nhận</Button>
                <Button variant="danger-outline" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'declined'); }}>Từ chối</Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className={`font-bold ${b.status === 'declined' ? 'text-muted-foreground' : 'text-ok'}`}>{OUTCOME[b.status]}</p>
                <Button variant="secondary" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'pending'); }}>Hoàn tác</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
