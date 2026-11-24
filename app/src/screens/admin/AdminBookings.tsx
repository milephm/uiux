import { useState } from 'react';
import { ApiFailure } from '../../api/client';
import type { BookingRequest } from '../../domain/types';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { AdminNav } from './AdminNav';
import { pendingFirst } from './pendingFirst';
import './admin.css';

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
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Yêu cầu đặt tour" back backLabel="Quay lại" />
      <AdminNav />
      {error && <p role="alert" className="adm-error">{error}</p>}
      {!hasPending && <p className="adm-empty">Không có mục nào đang chờ.</p>}
      <ul className="adm-list">
        {items.map((b) => (
          <li key={b.id} className="adm-item">
            <p className="adm-item__title">{formatDate('vi', b.date)} · {b.slot} · {b.groupSize} người</p>
            <p>{b.contactName} · {b.contact}</p>
            {b.dietNote !== '' && <p className="adm-item__meta">Ghi chú về ăn uống: {b.dietNote}</p>}
            {b.status === 'pending' ? (
              <div className="adm-actions">
                <Button variant="ok" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'confirmed'); }}>Xác nhận</Button>
                <Button variant="danger-outline" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'declined'); }}>Từ chối</Button>
              </div>
            ) : (
              <div className="adm-decided">
                <p className={`adm-outcome${b.status === 'declined' ? ' adm-outcome--no' : ''}`}>{OUTCOME[b.status]}</p>
                <Button variant="secondary" disabled={busyId === b.id} onClick={() => { void resolve(b.id, 'pending'); }}>Hoàn tác</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
