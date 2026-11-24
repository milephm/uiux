import { fixtureDish as dishById, fixtureDishesOfStall as dishesOfStall, fixtureStall as stallById } from '../../fixtures/lookup';
import type { Correction } from '../../domain/types';
import { vnDate, vnTime } from '../../domain/time';
import { patternSentence } from '../../domain/status';
import { formatDate, formatPrice } from '../../ui/format';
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

/** What visitors see now, so the person deciding has something to compare the message with. */
function currentValues(c: Correction): string {
  const stall = stallById(c.stallId);
  const one = c.dishId ? dishById(c.dishId) : undefined;
  const dishes = one ? [one] : dishesOfStall(c.stallId);
  const parts: string[] = [];
  if (c.category !== 'hours') parts.push(...dishes.map((d) => `${d.nameVi} ${formatPrice(d.price)}`));
  if (stall && (c.category === 'hours' || c.category === undefined)) parts.push(patternSentence('vi', stall));
  return parts.join(' · ');
}

export default function AdminCorrections() {
  const corrections = useService((s) => s.corrections);
  const resolve = useService((s) => s.resolveCorrection);
  const items = pendingFirst(corrections);
  const hasPending = items.some((c) => c.status === 'pending');

  return (
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Góp ý sửa thông tin" back backLabel="Quay lại" />
      <AdminNav />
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
              <>
                <p className="adm-item__meta">Khách đang thấy: {currentValues(c)}</p>
                <div className="adm-actions">
                  <Button variant="ok" onClick={() => resolve(c.id, 'approved')}>Duyệt</Button>
                  <Button variant="danger-outline" onClick={() => resolve(c.id, 'rejected')}>Từ chối</Button>
                </div>
              </>
            ) : (
              <div className="adm-decided">
                <p className={`adm-outcome${c.status === 'rejected' ? ' adm-outcome--no' : ''}`}>{OUTCOME[c.status]}</p>
                <Button variant="secondary" onClick={() => resolve(c.id, 'pending')}>Hoàn tác</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
