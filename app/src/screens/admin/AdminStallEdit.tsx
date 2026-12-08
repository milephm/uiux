import { useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { createStall, saveStall } from '../../api/client';
import { foodKindOf } from '../../domain/catalog';
import { FOOD_KIND_IDS, FOOD_KIND_INFO } from '../../domain/foodKinds';
import type { Bilingual, FoodKind, OwnerTerm, Photo, Stall, StallArt } from '../../domain/types';
import { vnDate } from '../../domain/time';
import { validateStall } from '../../domain/validate';
import type { AdminStall } from '../../shared/api';
import { useAdmin, useAdminNow } from '../../state/admin';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { formatPrice } from '../../ui/format';
import { MapPicker } from '../../ui/MapPicker';
import { AdminShell } from './AdminShell';
import { CorrectionNote, PinBlock, SaveBar } from './EditParts';
import { errorOf } from './fieldErrors';
import { CheckField, PairList, SelectField, TextField } from './fields';
import { PhotoFields } from './PhotoFields';
import { useSave } from './useSave';

const OWNER_TERMS: readonly (readonly [OwnerTerm, string])[] = (['cô', 'chú', 'bác', 'bà', 'anh', 'chị', 'anh/chị'] as const).map((t) => [t, t] as const);
const ARTS: readonly (readonly [StallArt, string])[] = [['bowl', 'Tô'], ['baguette', 'Bánh mì'], ['glass', 'Ly'], ['plate', 'Đĩa']];
const FOOD_KINDS: readonly (readonly [FoodKind, string])[] = FOOD_KIND_IDS.map((k) => [k, FOOD_KIND_INFO[k].vi] as const);
const KNOWN = ['number', 'name', 'ownerTerm', 'kind', 'art', 'foodKind', 'landmark', 'geo', 'pattern', 'busyHours', 'cashOnly', 'extras', 'allowOwnerPhotos', 'listed', 'demo', 'dataConfirmedOn', 'busyProfile', 'area', 'foundedYear', 'ownerName', 'photo'];

/** Everything the form edits; numbers stay text until saving so a half-typed value is not lost. */
interface StallForm {
  number: string; name: string; ownerTerm: OwnerTerm; kind: Bilingual; art: StallArt; foodKind: FoodKind; landmark: Bilingual;
  lat: string; lng: string; opens: string; usuallyEndsBy: string; untilSoldOut: boolean; busyHours: string;
  cashOnly: boolean; extras: Bilingual[]; allowOwnerPhotos: boolean; listed: boolean; demo: boolean; dataConfirmedOn: string;
  photo: Photo | undefined;
}

const toForm = (s: Stall | null, today: string): StallForm => ({
  number: s ? String(s.number) : '', name: s?.name ?? '', ownerTerm: s?.ownerTerm ?? 'cô',
  kind: s?.kind ?? { en: '', vi: '' }, art: s?.art ?? 'bowl', foodKind: s ? foodKindOf(s) : 'noodles', landmark: s?.landmark ?? { en: '', vi: '' },
  lat: s ? String(s.geo.lat) : '', lng: s ? String(s.geo.lng) : '',
  opens: s?.pattern.opens ?? '', usuallyEndsBy: s?.pattern.usuallyEndsBy ?? '', untilSoldOut: s?.pattern.untilSoldOut ?? false,
  busyHours: s?.busyHours.join(', ') ?? '', cashOnly: s?.cashOnly ?? false, extras: s?.extras ?? [],
  allowOwnerPhotos: s?.allowOwnerPhotos ?? false, listed: s?.listed ?? false, demo: s?.demo ?? false,
  dataConfirmedOn: s?.dataConfirmedOn ?? today, photo: s?.photo,
});

/** A typed number, or NaN (which the validator refuses) when the box is empty or not a number. */
const num = (text: string): number => (text.trim() === '' ? Number.NaN : Number(text));

/** The place the lat/lng fields hold, or null while either is empty or not a number. */
function placeOf(f: StallForm): { lat: number; lng: number } | null {
  const lat = num(f.lat), lng = num(f.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

/** The document to send: `previous` supplies what the form has no field for (a `demo` flag that was set, the busy profile, area, founding year, owner's name). */
function toDoc(f: StallForm, id: string, previous: Stall | null): unknown {
  return {
    ...(previous?.busyProfile !== undefined ? { busyProfile: previous.busyProfile } : {}),
    ...(previous?.area !== undefined ? { area: previous.area } : {}),
    ...(previous?.foundedYear !== undefined ? { foundedYear: previous.foundedYear } : {}),
    ...(previous?.ownerName !== undefined ? { ownerName: previous.ownerName } : {}),
    id, number: num(f.number), name: f.name, ownerTerm: f.ownerTerm, kind: f.kind, art: f.art, foodKind: f.foodKind, landmark: f.landmark,
    geo: { lat: num(f.lat), lng: num(f.lng) },
    pattern: { opens: f.opens, usuallyEndsBy: f.usuallyEndsBy, untilSoldOut: f.untilSoldOut },
    busyHours: f.busyHours.split(',').map((h) => h.trim()).filter((h) => h !== '').map(num),
    cashOnly: f.cashOnly, extras: f.extras, allowOwnerPhotos: f.allowOwnerPhotos, listed: f.listed,
    dataConfirmedOn: f.dataConfirmedOn, ...(f.demo || previous?.demo !== undefined ? { demo: f.demo } : {}),
    ...(f.photo ? { photo: f.photo } : {}),
  };
}

export default function AdminStallEdit() {
  const { stallId } = useParams();
  const overview = useAdmin((s) => s.overview);
  const refresh = useAdmin((s) => s.refresh);
  const [reloads, setReloads] = useState(0);
  const stall = stallId === undefined ? null : overview?.stalls.find((s) => s.id === stallId) ?? null;
  const reload = async () => { await refresh(); setReloads((n) => n + 1); };

  if (stallId !== undefined && !stall) {
    return (
      <AdminShell title="Sửa quán" back>
        <p role="alert" className="text-sm font-bold text-primary">Không tìm thấy quán này.</p>
      </AdminShell>
    );
  }
  return (
    <AdminShell title={stall ? `Quán ${String(stall.number)} – ${stall.name}` : 'Thêm quán'} back>
      <StallForm key={`${stallId ?? 'new'}-${String(reloads)}`} stall={stall} onReload={stall ? () => { void reload(); } : undefined} />
      {stall && <StallExtras stall={stall} />}
    </AdminShell>
  );
}

function StallForm({ stall, onReload }: { stall: AdminStall | null; onReload?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const refresh = useAdmin((s) => s.refresh);
  const correction = useAdmin((s) => s.overview?.corrections.find((c) => c.id === params.get('correction') && c.status === 'pending'));
  const today = vnDate(useAdminNow());
  const [form, setForm] = useState(() => toForm(stall, today));
  const [stamp, setStamp] = useState(stall?.updatedAt ?? '');
  const set = <K extends keyof StallForm>(key: K, value: StallForm[K]) => { setForm((f) => ({ ...f, [key]: value })); };

  const save = useSave<Stall>({
    saved: (location.state as { saved?: boolean } | null)?.saved === true,
    validate: () => validateStall(toDoc(form, stall?.id ?? 'new', stall)),
    send: async (doc) => {
      if (!stall) {
        const created = await createStall(doc);
        await refresh();
        void navigate(`/admin/stalls/${encodeURIComponent(created.id)}`, { replace: true, state: { saved: true } });
        return;
      }
      const saved = await saveStall(doc, { expectedUpdatedAt: stamp, ...(correction ? { resolvesCorrectionId: correction.id } : {}) });
      setStamp(saved.updatedAt);
      await refresh();
      if (correction) void navigate('/admin/corrections');
    },
  });
  const { errors } = save;
  const e = (path: string) => errorOf(errors, path);

  return (
    <form noValidate className="grid gap-4 min-[900px]:grid-cols-2 min-[900px]:items-start" onSubmit={(ev) => { ev.preventDefault(); void save.submit(); }}>
      {correction && <CorrectionNote correction={correction} />}
      <TextField label="Số quán" inputMode="numeric" value={form.number} error={e('number')} onChange={(v) => { set('number', v); }} />
      <TextField label="Tên quán" value={form.name} error={e('name')} onChange={(v) => { set('name', v); }} />
      <SelectField label="Cách xưng hô" value={form.ownerTerm} options={OWNER_TERMS} error={e('ownerTerm')} onChange={(v) => { set('ownerTerm', v); }} />
      <TextField label="Loại món (EN)" value={form.kind.en} error={e('kind.en')} onChange={(v) => { set('kind', { ...form.kind, en: v }); }} />
      <TextField label="Loại món (VI)" value={form.kind.vi} error={e('kind.vi')} onChange={(v) => { set('kind', { ...form.kind, vi: v }); }} />
      <SelectField label="Nhóm món (để khách lọc)" value={form.foodKind} options={FOOD_KINDS} error={e('foodKind')} onChange={(v) => { set('foodKind', v); }} />
      <SelectField label="Hình minh hoạ" value={form.art} options={ARTS} error={e('art')} onChange={(v) => { set('art', v); }} />
      <TextField label="Mốc tìm quán (EN)" value={form.landmark.en} error={e('landmark.en')} onChange={(v) => { set('landmark', { ...form.landmark, en: v }); }} />
      <TextField label="Mốc tìm quán (VI)" value={form.landmark.vi} error={e('landmark.vi')} onChange={(v) => { set('landmark', { ...form.landmark, vi: v }); }} />
      <MapPicker value={placeOf(form)} onChange={(p) => { setForm((f) => ({ ...f, lat: String(p.lat), lng: String(p.lng) })); }} />
      <TextField label="Vĩ độ" inputMode="decimal" value={form.lat} error={e('geo.lat')} onChange={(v) => { set('lat', v); }} />
      <TextField label="Kinh độ" inputMode="decimal" value={form.lng} error={e('geo.lng')} onChange={(v) => { set('lng', v); }} />
      <TextField label="Giờ mở" type="time" value={form.opens} error={e('pattern.opens')} onChange={(v) => { set('opens', v); }} />
      <TextField label="Thường hết lúc" type="time" value={form.usuallyEndsBy} error={e('pattern.usuallyEndsBy')} onChange={(v) => { set('usuallyEndsBy', v); }} />
      <CheckField label="Bán đến khi hết" checked={form.untilSoldOut} onChange={(v) => { set('untilSoldOut', v); }} />
      <TextField label="Giờ đông khách" hint="Các giờ từ 0 đến 23, cách nhau bằng dấu phẩy. Ví dụ: 7, 8, 12" value={form.busyHours} error={e('busyHours')} onChange={(v) => { set('busyHours', v); }} />
      <CheckField label="Chỉ nhận tiền mặt" checked={form.cashOnly} onChange={(v) => { set('cashOnly', v); }} />
      <PairList label="Phụ thu" items={form.extras} errors={errors} path="extras" order={['en', 'vi']} make={() => ({ en: '', vi: '' })} onChange={(v) => { set('extras', v); }} />
      <PhotoFields value={form.photo} errors={errors} allowLogo today={today} onChange={(v) => { set('photo', v); }} />
      <CheckField label="Cho phép ảnh chủ quán" checked={form.allowOwnerPhotos} onChange={(v) => { set('allowOwnerPhotos', v); }} />
      <CheckField label="Đang hiển thị cho khách" checked={form.listed} onChange={(v) => { set('listed', v); }} />
      <CheckField label="Dữ liệu trình diễn" checked={form.demo} onChange={(v) => { set('demo', v); }} />
      <div className="flex flex-wrap items-end gap-3 [&>*]:min-w-40 [&>*]:flex-1">
        <TextField label="Ngày xác nhận" type="date" value={form.dataConfirmedOn} error={e('dataConfirmedOn')} onChange={(v) => { set('dataConfirmedOn', v); }} />
        <Button variant="secondary" onClick={() => { set('dataConfirmedOn', today); }}>Xác nhận hôm nay</Button>
      </div>
      <SaveBar save={save} known={KNOWN} onReload={onReload} />
    </form>
  );
}

/** Below the form of an existing stall: its dishes and its vendor PIN. */
function StallExtras({ stall }: { stall: AdminStall }) {
  const all = useAdmin((s) => s.overview?.dishes);
  const dishes = (all ?? []).filter((d) => d.stallId === stall.id);
  return (
    <>
      <section className="flex flex-col gap-3" aria-labelledby="adm-dishes-title">
        <h2 id="adm-dishes-title" className="text-lg font-extrabold">Các món của quán</h2>
        <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-2">
          {dishes.map((d) => (
            <li key={d.id} className="outline-sun flex flex-row items-center justify-between gap-2 rounded-[1.5rem] bg-card p-4">
              <span>{d.nameVi} · {formatPrice(d.price)}{!d.listed && ' · Đang ẩn'}</span>
              <ButtonLink variant="secondary" to={`/admin/dishes/${encodeURIComponent(d.id)}`} aria-label={`Sửa ${d.nameVi}`}>Sửa</ButtonLink>
            </li>
          ))}
        </ul>
        <ButtonLink variant="secondary" to={`/admin/dishes/new?stall=${encodeURIComponent(stall.id)}`}>Thêm món</ButtonLink>
      </section>
      <PinBlock stall={stall} />
    </>
  );
}
