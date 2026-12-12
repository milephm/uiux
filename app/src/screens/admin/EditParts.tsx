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
import { SOURCE_LABEL } from './correctionSource';

/** The "Lưu" button and what a save leaves to say: done, fields to fix, a conflict, or another failure. */
export function SaveBar({ save, known, onReload }: { save: ReturnType<typeof useSave>; known: readonly string[]; onReload?: () => void }) {
  const stray = strayErrors(save.errors, known);
  return (
    <div className="sticky bottom-0 z-10 col-span-full flex flex-col gap-2 rounded-xl border border-border bg-card p-3 shadow-float sun:border-2 sun:border-foreground">
      {Object.keys(save.errors).length > 0 && <p role="alert" className="text-sm font-bold text-primary">Chưa lưu. Hãy sửa các ô báo lỗi.</p>}
      {stray.map((m) => <p key={m} className="text-sm font-bold text-primary">{m}</p>)}
      {save.conflict !== null && (
        <>
          <p role="alert" className="text-sm font-bold text-primary">{save.conflict}</p>
          {onReload && <Button variant="secondary" onClick={onReload}>Tải lại</Button>}
        </>
      )}
      {save.failure !== null && <p role="alert" className="text-sm font-bold text-primary">{save.failure}</p>}
      {save.saved && <p role="status" className="font-bold text-ok">Đã lưu.</p>}
      <Button type="submit" disabled={save.busy}>Lưu</Button>
    </div>
  );
}

/** The correction being approved by this edit: its text, who sent it and when. */
export function CorrectionNote({ correction }: { correction: AdminCorrection }) {
  return (
    <section className="outline-sun rounded-2xl bg-danger-tint p-4" aria-label="Góp ý đang xử lý">
      <p>{correction.text}</p>
      <p className="text-sm text-muted-foreground">
        {SOURCE_LABEL[correction.source]} · {formatDate('vi', vnDate(new Date(correction.createdAt)))}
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
    <section className="flex flex-col gap-3" aria-labelledby="adm-pin-title">
      <h2 id="adm-pin-title" className="text-lg font-extrabold">Mã PIN cho chủ quán</h2>
      <p>{stall.hasPin || pin !== null ? 'Quán đã có mã PIN.' : 'Quán chưa có mã PIN.'}</p>
      {pin !== null && (
        <div className="outline-sun rounded-2xl bg-danger-tint p-4">
          <p className="text-3xl font-extrabold tracking-[0.2em]">{pin}</p>
          <p>{`${window.location.origin}/vendor?stall=${String(stall.number)}`}</p>
          <p>Hãy ghi lại ngay. Mã này sẽ không hiện lại.</p>
        </div>
      )}
      {error !== null && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
      <Button variant="secondary" disabled={busy} onClick={() => { setAsking(true); }}>Tạo mã PIN mới</Button>
      <Sheet open={asking} onClose={() => { setAsking(false); }} title="Mã cũ sẽ hết hiệu lực. Tạo mã mới?">
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => { void make(); }}>Tạo mã mới</Button>
          <Button variant="secondary" onClick={() => { setAsking(false); }}>Không</Button>
        </div>
      </Sheet>
    </section>
  );
}
