import { useState } from 'react';
import type { Correction } from '../../domain/types';
import { vnDate, vnTime } from '../../domain/time';
import { patternSentence } from '../../domain/status';
import type { AdminCorrection, AdminOverview } from '../../shared/api';
import { ApiFailure } from '../../api/client';
import { formatDate, formatPrice } from '../../ui/format';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { AdminShell } from './AdminShell';
import { pendingFirst } from './pendingFirst';

const CATEGORY: Record<NonNullable<Correction['category']>, string> = {
  price: 'Giá', hours: 'Giờ bán', ingredients: 'Nguyên liệu', other: 'Khác',
};
const OUTCOME = { approved: 'Đã duyệt', rejected: 'Đã từ chối' } as const;
const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';

const when = (iso: string) => `${formatDate('vi', vnDate(new Date(iso)))} ${vnTime(new Date(iso))}`;

/** What visitors see now, so the person deciding has something to compare the message with. */
function currentValues(c: Correction, o: AdminOverview): string {
  const stall = o.stalls.find((s) => s.id === c.stallId);
  const one = c.dishId ? o.dishes.find((d) => d.id === c.dishId) : undefined;
  const dishes = one ? [one] : o.dishes.filter((d) => d.stallId === c.stallId);
  const parts: string[] = [];
  if (c.category !== 'hours') parts.push(...dishes.map((d) => `${d.nameVi} ${formatPrice(d.price)}`));
  if (stall && (c.category === 'hours' || c.category === undefined)) parts.push(patternSentence('vi', stall));
  return parts.join(' · ');
}

/** The editor that fixes what the correction is about: its dish, else its stall. */
function editorOf(c: AdminCorrection): string {
  const q = `?correction=${encodeURIComponent(c.id)}`;
  return c.dishId ? `/admin/dishes/${encodeURIComponent(c.dishId)}${q}` : `/admin/stalls/${encodeURIComponent(c.stallId)}${q}`;
}

export default function AdminCorrections() {
  const overview = useAdmin((s) => s.overview);
  const setCorrection = useAdmin((s) => s.setCorrection);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!overview) return null;
  const items = pendingFirst(overview.corrections);
  const hasPending = items.some((c) => c.status === 'pending');
  const stallName = (id: string) => overview.stalls.find((s) => s.id === id)?.name ?? id;
  const dishName = (id: string) => overview.dishes.find((d) => d.id === id)?.nameVi ?? id;

  const decide = async (id: string, status: 'rejected' | 'pending') => {
    setBusyId(id);
    setError(null);
    try {
      await setCorrection(id, status);
    } catch (e) {
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell title="Góp ý sửa thông tin">
      {error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      {!hasPending && <p className="text-muted-foreground">Không có mục nào đang chờ.</p>}
      <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
        {items.map((c) => (
          <li key={c.id} className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-card p-4">
            <p className="font-bold">
              {stallName(c.stallId)}
              {c.dishId && ` · ${dishName(c.dishId)}`}
            </p>
            <p>{c.text}</p>
            <p className="text-sm text-muted-foreground">
              <span>{c.source === 'regular' ? 'Khách quen' : 'Du khách'}</span>
              {c.category && <span> · {CATEGORY[c.category]}</span>}
              <span> · {when(c.createdAt)}</span>
            </p>
            {c.status === 'pending' ? (
              <>
                <p className="text-sm text-muted-foreground">Khách đang thấy: {currentValues(c, overview)}</p>
                <div className="flex flex-wrap gap-2">
                  <ButtonLink variant="ok" to={editorOf(c)}>Sửa và duyệt</ButtonLink>
                  <Button variant="danger-outline" disabled={busyId === c.id} onClick={() => { void decide(c.id, 'rejected'); }}>Từ chối</Button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={`font-bold ${c.status === 'rejected' ? 'text-muted-foreground' : 'text-ok'}`}>{OUTCOME[c.status]}</p>
                  {c.resolvedAt && <p className="text-sm text-muted-foreground">{c.resolvedBy ?? ''} · {when(c.resolvedAt)}</p>}
                </div>
                {/* An approved item has no undo: the edit it came with is not rolled back. */}
                {c.status === 'rejected' && (
                  <Button variant="secondary" disabled={busyId === c.id} onClick={() => { void decide(c.id, 'pending'); }}>Hoàn tác</Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
