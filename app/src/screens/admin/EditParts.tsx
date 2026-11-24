import { useState } from 'react';
import { ApiFailure, newPin } from '../../api/client';
import { vnDate } from '../../domain/time';
import type { AdminCorrection, AdminStall } from '../../shared/api';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { Sheet } from '../../ui/Sheet';
import type { useSave } from './useSave';
import { strayErrors } from './fieldErrors';
import './admin.css';

/** The "Lưu" button and what a save leaves to say: done, fields to fix, a conflict, or another failure. */
export function SaveBar({ save, known, onReload }: { save: ReturnType<typeof useSave>; known: readonly string[]; onReload?: () => void }) {
  const stray = strayErrors(save.errors, known);
  return (
    <div className="adm-savebar">
      {Object.keys(save.errors).length > 0 && <p role="alert" className="adm-error">Chưa lưu. Hãy sửa các ô báo lỗi.</p>}
      {stray.map((m) => <p key={m} className="adm-field__error">{m}</p>)}
      {save.conflict !== null && (
        <>
          <p role="alert" className="adm-error">{save.conflict}</p>
          {onReload && <Button variant="secondary" onClick={onReload}>Tải lại</Button>}
        </>
      )}
      {save.failure !== null && <p role="alert" className="adm-error">{save.failure}</p>}
      {save.saved && <p role="status" className="adm-ok">Đã lưu.</p>}
      <Button type="submit" disabled={save.busy}>Lưu</Button>
    </div>
  );
}

/** The correction being approved by this edit: its text, who sent it and when. */
export function CorrectionNote({ correction }: { correction: AdminCorrection }) {
  return (
    <section className="adm-seen" aria-label="Góp ý đang xử lý">
      <p>{correction.text}</p>
      <p className="adm-item__meta">
        {correction.source === 'regular' ? 'Khách quen' : 'Du khách'} · {formatDate('vi', vnDate(new Date(correction.createdAt)))}
      </p>
    </section>
  );
}

/** "Mã PIN cho chủ quán": a new PIN after a confirmation, shown once with the link the vendor opens. */
export function PinBlock({ stall }: { stall: AdminStall }) {
  const refresh = useAdmin((s) => s.refresh);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const make = async () => {
    setBusy(true);
    setError(null);
    try {
      setPin(await newPin(stall.id));
      setAsking(false);
      void refresh();
    } catch (e) {
      setAsking(false);
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : 'Chưa làm được. Thử lại sau.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="adm-block" aria-labelledby="adm-pin-title">
      <h2 id="adm-pin-title" className="adm-block__title">Mã PIN cho chủ quán</h2>
      <p>{stall.hasPin || pin !== null ? 'Quán đã có mã PIN.' : 'Quán chưa có mã PIN.'}</p>
      {pin !== null && (
        <div className="adm-seen">
          <p className="adm-pin">{pin}</p>
          <p>{`${window.location.origin}/vendor?stall=${String(stall.number)}`}</p>
          <p>Hãy ghi lại ngay. Mã này sẽ không hiện lại.</p>
        </div>
      )}
      {error !== null && <p role="alert" className="adm-error">{error}</p>}
      <Button variant="secondary" disabled={busy} onClick={() => { setAsking(true); }}>Tạo mã PIN mới</Button>
      <Sheet open={asking} onClose={() => { setAsking(false); }} title="Mã cũ sẽ hết hiệu lực. Tạo mã mới?">
        <div className="adm-actions">
          <Button disabled={busy} onClick={() => { void make(); }}>Tạo mã mới</Button>
          <Button variant="secondary" onClick={() => { setAsking(false); }}>Không</Button>
        </div>
      </Sheet>
    </section>
  );
}
