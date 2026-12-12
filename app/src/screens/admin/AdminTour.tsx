import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { ApiFailure, saveTour } from '../../api/client';
import { isTourConfig, seatsPerDay, type TourConfig, type TourStop } from '../../domain/tour';
import type { OwnerTerm } from '../../domain/types';
import { useAdmin, useIsManager } from '../../state/admin';
import { Button } from '../../ui/Button';
import { AdminShell } from './AdminShell';
import { CheckField, FieldGroup, SelectField, TextField } from './fields';

const GENERIC_ERROR = 'Chưa lưu được. Thử lại sau.';
const WEEKDAYS: readonly (readonly [number, string])[] = [[1, 'Thứ hai'], [2, 'Thứ ba'], [3, 'Thứ tư'], [4, 'Thứ năm'], [5, 'Thứ sáu'], [6, 'Thứ bảy'], [0, 'Chủ nhật']];
const TERMS: readonly (readonly [OwnerTerm, string])[] = [['cô', 'Cô'], ['chú', 'Chú'], ['chị', 'Chị'], ['anh', 'Anh'], ['bác', 'Bác'], ['bà', 'Bà']];

/** The form keeps numbers as typed text, so a half-typed field is not turned into 0 under the user's fingers. */
interface Form {
  titleVi: string; titleEn: string; guideName: string; guideTerm: OwnerTerm;
  startTime: string; hours: string; minGroup: string; maxGroup: string; seats: string;
  price: string; pricePer: 'person' | 'group'; weekdays: number[]; horizonDays: string; stops: TourStop[];
}

const toForm = (t: TourConfig): Form => ({
  titleVi: t.title.vi, titleEn: t.title.en, guideName: t.guide.name, guideTerm: t.guide.term,
  startTime: t.startTime, hours: String(t.hours), minGroup: String(t.minGroup), maxGroup: String(t.maxGroup),
  seats: String(seatsPerDay(t)), price: String(t.price), pricePer: t.pricePer ?? 'person',
  weekdays: [...t.weekdays], horizonDays: String(t.horizonDays), stops: t.stops.map((s) => ({ ...s, note: { ...s.note } })),
});

const toTour = (f: Form): TourConfig => ({
  title: { vi: f.titleVi.trim(), en: f.titleEn.trim() },
  guide: { name: f.guideName.trim(), term: f.guideTerm },
  startTime: f.startTime, hours: Number(f.hours), minGroup: Number(f.minGroup), maxGroup: Number(f.maxGroup),
  seatsPerDay: Number(f.seats), price: Number(f.price), pricePer: f.pricePer,
  weekdays: [...f.weekdays].sort((a, b) => a - b), horizonDays: Number(f.horizonDays),
  stops: f.stops.map((s) => ({ stallId: s.stallId, note: { vi: s.note.vi.trim(), en: s.note.en.trim() } })),
});

/** What is wrong with the form, in the words of the field, or null when it can be saved. */
function problem(f: Form, t: TourConfig): string | null {
  if (t.title.vi === '' || t.title.en === '') return 'Cần tên tour bằng cả tiếng Việt và tiếng Anh.';
  if (t.guide.name === '') return 'Cần tên người dẫn.';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.startTime)) return 'Giờ bắt đầu chưa đúng.';
  if (!Number.isInteger(t.minGroup) || !Number.isInteger(t.maxGroup) || t.minGroup < 1 || t.minGroup > t.maxGroup) return 'Số người: tối thiểu từ 1 và không lớn hơn tối đa.';
  if (!Number.isInteger(t.seatsPerDay) || (t.seatsPerDay ?? 0) < t.maxGroup) return 'Số chỗ mỗi ngày phải ít nhất bằng một nhóm đầy.';
  if (f.weekdays.length === 0) return 'Chọn ít nhất một ngày trong tuần.';
  if (new Set(t.stops.map((s) => s.stallId)).size !== t.stops.length) return 'Một quán chỉ có một lần trong lộ trình.';
  if (!isTourConfig(t)) return 'Kiểm tra lại số giờ (1–24), giá và số ngày đặt trước (2–365).';
  return null;
}

/** A1-Tour: the association sets the walking tour itself; nothing about it is fixed in the code (FR-19). */
export default function AdminTour() {
  const saved = useAdmin((s) => s.overview?.tour);
  const allStalls = useAdmin((s) => s.overview?.stalls);
  const stalls = (allStalls ?? []).filter((x) => x.listed);
  const refresh = useAdmin((s) => s.refresh);
  const manager = useIsManager();
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (!saved) return null;
  const f = form ?? toForm(saved);
  const set = (patch: Partial<Form>) => { setForm({ ...f, ...patch }); setDone(false); };
  const setStop = (i: number, stop: TourStop) => set({ stops: f.stops.map((s, j) => (j === i ? stop : s)) });
  const move = (i: number, by: -1 | 1) => {
    const stops = [...f.stops];
    const [it] = stops.splice(i, 1);
    if (it) stops.splice(i + by, 0, it);
    set({ stops });
  };
  const free = stalls.find((s) => !f.stops.some((x) => x.stallId === s.id));

  const save = async () => {
    const tour = toTour(f);
    const wrong = problem(f, tour);
    setError(wrong);
    if (wrong !== null) return;
    setBusy(true);
    try {
      await saveTour(tour);
      setForm(null);
      setDone(true);
      await refresh();
    } catch (e) {
      setError(e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell title="Sửa tour đi bộ" eyebrow="Tour" back>
      <p className="text-muted-foreground">Khách thấy thay đổi trong khoảng 10 giây. Yêu cầu đã gửi giữ nguyên ngày và số người.</p>
      <FieldGroup legend="Tour">
        <TextField label="Tên tour (tiếng Việt)" value={f.titleVi} onChange={(v) => set({ titleVi: v })} />
        <TextField label="Tên tour (tiếng Anh)" value={f.titleEn} onChange={(v) => set({ titleEn: v })} />
        <div className="grid grid-cols-2 items-start gap-3">
          <SelectField label="Người dẫn xưng" value={f.guideTerm} options={TERMS} onChange={(v) => set({ guideTerm: v })} />
          <TextField label="Tên người dẫn" value={f.guideName} onChange={(v) => set({ guideName: v })} />
        </div>
      </FieldGroup>
      <FieldGroup legend="Giờ và số người">
        <div className="grid grid-cols-2 items-start gap-3">
          <TextField label="Giờ bắt đầu" type="time" value={f.startTime} onChange={(v) => set({ startTime: v })}
            hint="Nên sau giờ khách quen ăn sáng (6–8 giờ)." />
          <TextField label="Số giờ" inputMode="numeric" value={f.hours} onChange={(v) => set({ hours: v })} />
          <TextField label="Ít nhất (người)" inputMode="numeric" value={f.minGroup} onChange={(v) => set({ minGroup: v })} hint="1 = khách đi một mình cũng đặt được." />
          <TextField label="Nhiều nhất (người)" inputMode="numeric" value={f.maxGroup} onChange={(v) => set({ maxGroup: v })} />
        </div>
        <TextField label="Số chỗ mỗi ngày (mọi nhóm cộng lại)" inputMode="numeric" value={f.seats} onChange={(v) => set({ seats: v })}
          hint="Hết chỗ thì ngày đó hiện “Hết chỗ” cho khách. Yêu cầu chờ duyệt cũng giữ chỗ; từ chối thì trả chỗ." />
      </FieldGroup>
      <FieldGroup legend="Giá">
        <div className="grid grid-cols-2 items-start gap-3">
          <TextField label="Giá (nghìn đồng)" inputMode="numeric" value={f.price} onChange={(v) => set({ price: v })} />
          <SelectField label="Tính giá" value={f.pricePer} options={[['person', 'Mỗi người'], ['group', 'Cả nhóm']] as const} onChange={(v) => set({ pricePer: v })} />
        </div>
      </FieldGroup>
      <FieldGroup legend="Ngày có tour">
        <div className="grid grid-cols-2 gap-x-3 min-[600px]:grid-cols-4">
          {WEEKDAYS.map(([d, name]) => (
            <CheckField key={d} label={name} checked={f.weekdays.includes(d)}
              onChange={(on) => set({ weekdays: on ? [...f.weekdays, d] : f.weekdays.filter((x) => x !== d) })} />
          ))}
        </div>
        <TextField label="Nhận đặt trước tối đa (ngày)" inputMode="numeric" value={f.horizonDays} onChange={(v) => set({ horizonDays: v })} />
      </FieldGroup>
      <FieldGroup legend="Lộ trình">
        {f.stops.length === 0 && <p className="text-muted-foreground">Chưa có quán nào. Khách chỉ thấy giờ, giá và số người.</p>}
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {f.stops.map((stop, i) => (
            <li key={`${stop.stallId}-${String(i)}`} className="flex flex-col gap-2 rounded-xl bg-band p-3">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <SelectField label={`Điểm ${String(i + 1)}`} value={stop.stallId}
                    options={stalls.map((s) => [s.id, `#${String(s.number)} ${s.name}`] as const)}
                    onChange={(v) => setStop(i, { ...stop, stallId: v })} />
                </div>
                <Button variant="ghost" size="icon" aria-label={`Đưa điểm ${String(i + 1)} lên`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={20} aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon" aria-label={`Đưa điểm ${String(i + 1)} xuống`} disabled={i === f.stops.length - 1} onClick={() => move(i, 1)}><ArrowDown size={20} aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon" aria-label={`Bỏ điểm ${String(i + 1)}`} onClick={() => set({ stops: f.stops.filter((_, j) => j !== i) })}><Trash2 size={20} aria-hidden="true" /></Button>
              </div>
              <div className="grid grid-cols-2 items-start gap-3">
                <TextField label="Ghi chú (tiếng Việt)" value={stop.note.vi} onChange={(v) => setStop(i, { ...stop, note: { ...stop.note, vi: v } })} />
                <TextField label="Ghi chú (tiếng Anh)" value={stop.note.en} onChange={(v) => setStop(i, { ...stop, note: { ...stop.note, en: v } })} />
              </div>
            </li>
          ))}
        </ol>
        {free && (
          <Button variant="secondary" onClick={() => set({ stops: [...f.stops, { stallId: free.id, note: { vi: '', en: '' } }] })}>
            <Plus size={18} aria-hidden="true" />Thêm quán
          </Button>
        )}
      </FieldGroup>
      {error !== null && <p role="alert" className="font-bold text-primary">{error}</p>}
      {done && <p role="status" className="font-bold text-ok">Đã lưu. Khách sẽ thấy tour mới.</p>}
      {!manager && <p className="text-muted-foreground">Chỉ tài khoản quản lý lưu được thay đổi của tour. Bạn vẫn xem được mọi thứ ở đây.</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !manager} onClick={() => { void save(); }}>Lưu tour</Button>
        {form !== null && <Button variant="secondary" disabled={busy} onClick={() => { setForm(null); setError(null); }}>Bỏ thay đổi</Button>}
      </div>
    </AdminShell>
  );
}
