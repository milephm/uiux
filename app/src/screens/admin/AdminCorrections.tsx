import { dishById } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import type { Correction } from '../../domain/types';
import { vnDate, vnTime } from '../../domain/time';
import { formatDate } from '../../ui/format';
import { useService } from '../../state/stores';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { AdminNav } from './AdminNav';
import { pendingFirst } from './pendingFirst';
import './admin.css';

const CATEGORY: Record<NonNullable<Correction['category']>, string> = {
  price: 'Giá', hours: 'Giờ bán', ingredients: 'Nguyên liệu', other: 'Khác',
};
const OUTCOME = { approved: 'Đã duyệt', rejected: 'Đã từ chối' } as const;

export default function AdminCorrections() {
  const corrections = useService((s) => s.corrections);
  const resolve = useService((s) => s.resolveCorrection);
  const items = pendingFirst(corrections);
  const hasPending = items.some((c) => c.status === 'pending');

  return (
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Góp ý sửa thông tin" back backLabel="Quay lại" />
      <AdminNav />
      <p className="adm-note">Bản thử: bấm Duyệt chỉ đánh dấu là đã xem. Thông tin khách thấy chưa đổi.</p>
      {!hasPending && <p className="adm-empty">Không có mục nào đang chờ.</p>}
      <ul className="adm-list">
        {items.map((c) => (
          <li key={c.id} className="adm-item">
            <p className="adm-item__title">
              {stallById(c.stallId)?.name ?? c.stallId}
              {c.dishId && ` · ${dishById(c.dishId)?.nameVi ?? c.dishId}`}
            </p>
            <p>{c.text}</p>
            <p className="adm-item__meta">
              <span>{c.source === 'regular' ? 'Khách quen' : 'Du khách'}</span>
              {c.category && <span> · {CATEGORY[c.category]}</span>}
              <span> · {formatDate('vi', vnDate(new Date(c.createdAt)))} {vnTime(new Date(c.createdAt))}</span>
            </p>
            {c.status === 'pending' ? (
              <div className="adm-actions">
                <Button variant="ok" onClick={() => resolve(c.id, 'approved')}>Duyệt</Button>
                <Button variant="danger-outline" onClick={() => resolve(c.id, 'rejected')}>Từ chối</Button>
              </div>
            ) : (
              <p className={`adm-outcome${c.status === 'rejected' ? ' adm-outcome--no' : ''}`}>{OUTCOME[c.status]}</p>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
