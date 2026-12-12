import { useEffect, useState } from 'react';
import { ApiFailure, fetchAudit } from '../../api/client';
import { AUDIT_LABEL } from '../../domain/accounts';
import { vnDate, vnTime } from '../../domain/time';
import type { AuditEntry } from '../../shared/api';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { AdminShell } from './AdminShell';

// "Nhật ký thay đổi" (Phase 3): the latest 200 changes made in the back office, newest first, grouped by day.

const label = (action: string): string => (action in AUDIT_LABEL ? AUDIT_LABEL[action as keyof typeof AUDIT_LABEL] : action);

export default function AdminLog() {
  const refresh = useAdmin((s) => s.refresh);
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [who, setWho] = useState('');

  const load = async () => {
    try {
      setEntries((await fetchAudit()).entries);
    } catch (e) {
      if (e instanceof ApiFailure && e.status === 401) await refresh(); // signs out
      else setFailed(true);
    }
  };
  // Read once when the page opens; "Thử lại" reads again.
  const [opened] = useState(() => load);
  useEffect(() => { void opened(); }, [opened]);

  const people = [...new Set((entries ?? []).map((e) => e.username))].sort();
  const shown = (entries ?? []).filter((e) => who === '' || e.username === who);
  const days = new Map<string, AuditEntry[]>();
  for (const e of shown) {
    const day = vnDate(new Date(e.at));
    days.set(day, [...(days.get(day) ?? []), e]);
  }

  return (
    <AdminShell title="Nhật ký thay đổi">
      <p className="text-muted-foreground">Mọi thay đổi trong trang của Hội: ai làm, làm gì, lúc nào (giờ thật). Mật khẩu và mã PIN không bao giờ được ghi.</p>
      {failed && (
        <div role="alert" className="flex flex-col gap-2">
          <p className="font-bold text-primary">Chưa tải được nhật ký.</p>
          <Button variant="secondary" onClick={() => { setFailed(false); void load(); }}>Thử lại</Button>
        </div>
      )}
      {entries !== null && people.length > 1 && (
        <label className="flex flex-col gap-1 text-sm font-semibold">Người làm
          <select className="outline-sun min-h-11 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground" value={who} onChange={(e) => { setWho(e.target.value); }}>
            <option value="">Tất cả</option>
            {people.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
      )}
      {entries !== null && shown.length === 0 && <p>Chưa có thay đổi nào.</p>}
      {[...days].map(([day, list]) => (
        <section key={day} aria-label={formatDate('vi', day)} className="flex flex-col gap-2">
          <h2>{formatDate('vi', day)}</h2>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {list.map((e) => (
              <li key={e.id} className="outline-sun flex flex-col gap-0.5 rounded-[1.25rem] bg-card p-3">
                <span><strong>{vnTime(new Date(e.at))}</strong>{` · ${e.username} · ${label(e.action)}`}{e.target ? ` · ${e.target}` : ''}</span>
                {e.detail && <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{e.detail}</span>}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </AdminShell>
  );
}
