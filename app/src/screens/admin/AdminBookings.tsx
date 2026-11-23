import { useService } from '../../state/stores';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { AdminNav } from './AdminNav';
import { pendingFirst } from './pendingFirst';
import './admin.css';

const OUTCOME = { confirmed: 'Đã xác nhận', declined: 'Đã từ chối' } as const;

export default function AdminBookings() {
  const bookings = useService((s) => s.bookings);
  const resolve = useService((s) => s.resolveBooking);
  const items = pendingFirst(bookings);
  const hasPending = items.some((b) => b.status === 'pending');

  return (
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Yêu cầu đặt tour" back backLabel="Quay lại" />
      <AdminNav />
      {!hasPending && <p className="adm-empty">Không có mục nào đang chờ.</p>}
      <ul className="adm-list">
        {items.map((b) => (
          <li key={b.id} className="adm-item">
            <p className="adm-item__title">{formatDate('vi', b.date)} · {b.slot} · {b.groupSize} người</p>
            <p>{b.contactName} · {b.contact}</p>
            {b.dietNote !== '' && <p className="adm-item__meta">Ghi chú về ăn uống: {b.dietNote}</p>}
            {b.status === 'pending' ? (
              <div className="adm-actions">
                <Button variant="ok" onClick={() => resolve(b.id, 'confirmed')}>Xác nhận</Button>
                <Button variant="danger-outline" onClick={() => resolve(b.id, 'declined')}>Từ chối</Button>
              </div>
            ) : (
              <div className="adm-decided">
                <p className={`adm-outcome${b.status === 'declined' ? ' adm-outcome--no' : ''}`}>{OUTCOME[b.status]}</p>
                <Button variant="secondary" onClick={() => resolve(b.id, 'pending')}>Hoàn tác</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
