import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiFailure } from '../../api/client';
import { FOOD_KIND_INFO } from '../../domain/foodKinds';
import { vnDate, vnTime } from '../../domain/time';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { formatDate } from '../../ui/format';
import { AdminShell } from './AdminShell';
import { pendingFirst } from './pendingFirst';

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const when = (iso: string) => `${formatDate('vi', vnDate(new Date(iso)))} ${vnTime(new Date(iso))}`;

export default function AdminRegistrations() {
  const registrations = useAdmin((s) => s.overview?.registrations);
  const approve = useAdmin((s) => s.approveRegistration);
  const reject = useAdmin((s) => s.rejectRegistration);
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!registrations) return null;
  const items = pendingFirst(registrations);
  const hasPending = items.some((r) => r.status === 'pending');

  const run = async (id: string, call: () => Promise<void>) => {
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
  const approveIt = (id: string) => run(id, async () => {
    const stallId = await approve(id);
    if (stallId !== null) void navigate(`/admin/stalls/${encodeURIComponent(stallId)}`);
  });
  const rejectIt = (id: string) => run(id, async () => {
    await reject(id, reason.trim());
    setRejecting(null);
    setReason('');
  });

  return (
    <AdminShell title="Đăng ký quán">
      {error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      {!hasPending && <p className="text-muted-foreground">Không có đăng ký nào đang chờ.</p>}
      <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
        {items.map((r) => (
          <li key={r.id} className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-card p-4">
            <p className="font-bold">{r.stallName}</p>
            <p>{r.ownerName} · {r.phone}</p>
            <p>{r.address}</p>
            <p className="text-sm text-muted-foreground">
              {FOOD_KIND_INFO[r.foodKind].vi} · Giờ bán: {r.hours} · {r.allowOwnerPhotos ? 'Cho phép chụp ảnh chủ quán' : 'Không chụp ảnh chủ quán'} · {when(r.createdAt)}
            </p>
            {r.status === 'pending' ? (
              rejecting === r.id ? (
                <div className="flex flex-col gap-2">
                  <label htmlFor={`reason-${r.id}`} className="text-sm font-semibold">Lý do từ chối (có thể để trống)</label>
                  <input id={`reason-${r.id}`} className="outline-sun min-h-11 rounded-xl border border-input bg-card px-3 text-base text-foreground"
                    value={reason} maxLength={300} onChange={(e) => { setReason(e.target.value); }} />
                  <div className="flex flex-wrap gap-2">
                    <Button variant="danger-outline" disabled={busyId === r.id} onClick={() => { void rejectIt(r.id); }}>Từ chối đăng ký</Button>
                    <Button variant="secondary" onClick={() => { setRejecting(null); setReason(''); }}>Không từ chối</Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button variant="ok" disabled={busyId === r.id} onClick={() => { void approveIt(r.id); }}>Duyệt</Button>
                  <Button variant="danger-outline" disabled={busyId === r.id} onClick={() => { setRejecting(r.id); setReason(''); }}>Từ chối</Button>
                </div>
              )
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className={`font-bold ${r.status === 'rejected' ? 'text-muted-foreground' : 'text-ok'}`}>{r.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'}</p>
                  {r.resolvedAt && <p className="text-sm text-muted-foreground">{r.resolvedBy ?? ''} · {when(r.resolvedAt)}</p>}
                  {r.rejectReason && <p className="text-sm text-muted-foreground">Lý do: {r.rejectReason}</p>}
                </div>
                {r.status === 'approved' && r.stallId && <ButtonLink variant="secondary" to={`/admin/stalls/${encodeURIComponent(r.stallId)}`}>Mở quán</ButtonLink>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
