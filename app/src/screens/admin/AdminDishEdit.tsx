import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { createDish, saveDish } from '../../api/client';
import type { Dish, OrderOption, Substance } from '../../domain/types';
import { vnDate } from '../../domain/time';
import { validateDish } from '../../domain/validate';
import type { AdminDish } from '../../shared/api';
import { useAdmin, useAdminNow } from '../../state/admin';
import { AdminShell } from './AdminShell';
import { CorrectionNote, SaveBar } from './EditParts';
import { errorOf } from './fieldErrors';
import { CheckField, PairList, SelectField, SubstanceGroup, TextField } from './fields';
import { PhotoFields } from './PhotoFields';
import { useSave } from './useSave';

const AVAILABILITY: readonly (readonly [Dish['availability'], string])[] = [
  ['daily', 'Hằng ngày'], ['lunar_1_15', 'Mùng 1 và rằm'], ['on_request', 'Khi khách hỏi'],
];
const SPICE: readonly (readonly [`${0 | 1 | 2 | 3}`, string])[] = [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']];
const KNOWN = ['nameVi', 'sayIt', 'desc', 'price', 'spice', 'ingredients', 'contains', 'mayContain', 'removable', 'options', 'availability', 'vendorConfirmedOn', 'associationVerifiedOn', 'stallConfirmedOn', 'howToEat', 'facts', 'listed', 'photo'];

/** Everything the form edits; numbers stay text until saving so a half-typed value is not lost. */
interface DishForm {
  nameVi: string; sayIt: string; desc: Dish['desc']; min: string; max: string; priceDate: string; source: string; spice: `${0 | 1 | 2 | 3}`;
  /** Not edited here: kept as the dish has it. */
  datePrecision?: Dish['price']['datePrecision'];
  ingredients: Dish['ingredients']; contains: Substance[]; mayContain: Substance[]; removable: Substance[];
  options: OrderOption[]; availability: Dish['availability']; vendorConfirmedOn: string; associationVerifiedOn: string;
  howToEat: Dish['howToEat']; listed: boolean; photo: Dish['photo'];
}

const toForm = (d: Dish | null, today: string): DishForm => ({
  nameVi: d?.nameVi ?? '', sayIt: d?.sayIt ?? '', desc: d?.desc ?? { en: '', vi: '' },
  min: d ? String(d.price.min) : '', max: d ? String(d.price.max) : '', priceDate: d?.price.confirmedOn ?? today, source: d?.price.source ?? '',
  ...(d?.price.datePrecision !== undefined ? { datePrecision: d.price.datePrecision } : {}),
  spice: d ? `${d.spice}` : '0', ingredients: d?.ingredients ?? [], contains: d?.contains ?? [], mayContain: d?.mayContain ?? [], removable: d?.removable ?? [],
  options: d?.options ?? [], availability: d?.availability ?? 'daily', vendorConfirmedOn: d?.vendorConfirmedOn ?? '',
  associationVerifiedOn: d?.associationVerifiedOn ?? '', howToEat: d?.howToEat ?? [], listed: d?.listed ?? false, photo: d?.photo,
});

/** A typed number, or NaN (which the validator refuses) when the box is empty or not a number. */
const num = (text: string): number => (text.trim() === '' ? Number.NaN : Number(text));

/** Each new option needs an id of its own; the id is not shown. */
function withOptionIds(options: OrderOption[]): OrderOption[] {
  const taken = new Set(options.map((o) => o.id).filter((id) => id !== ''));
  let n = 0;
  return options.map((o) => {
    if (o.id !== '') return o;
    do n++; while (taken.has(`tuy-chon-${String(n)}`));
    taken.add(`tuy-chon-${String(n)}`);
    return { ...o, id: `tuy-chon-${String(n)}` };
  });
}

/** The document to send: `previous` supplies what the form has no field for (the dish's facts). */
function toDoc(f: DishForm, id: string, stallId: string, previous: Dish | null): unknown {
  return {
    ...(previous?.facts !== undefined ? { facts: previous.facts } : {}),
    // Kept as the stall set it; the server drops it when the ingredients change.
    ...(previous?.stallConfirmedOn !== undefined ? { stallConfirmedOn: previous.stallConfirmedOn } : {}),
    id, stallId, nameVi: f.nameVi, sayIt: f.sayIt, desc: f.desc,
    price: {
      min: num(f.min), max: num(f.max), confirmedOn: f.priceDate, ...(f.source.trim() === '' ? {} : { source: f.source }),
      ...(f.datePrecision !== undefined ? { datePrecision: f.datePrecision } : {}),
    },
    spice: Number(f.spice), ingredients: f.ingredients, contains: f.contains, mayContain: f.mayContain, removable: f.removable,
    options: withOptionIds(f.options), availability: f.availability,
    ...(f.vendorConfirmedOn === '' ? {} : { vendorConfirmedOn: f.vendorConfirmedOn }),
    ...(f.associationVerifiedOn === '' ? {} : { associationVerifiedOn: f.associationVerifiedOn }),
    howToEat: f.howToEat, listed: f.listed, ...(f.photo ? { photo: f.photo } : {}),
  };
}

export default function AdminDishEdit() {
  const { dishId } = useParams();
  const [params] = useSearchParams();
  const overview = useAdmin((s) => s.overview);
  const refresh = useAdmin((s) => s.refresh);
  const [reloads, setReloads] = useState(0);
  const dish = dishId === undefined ? null : overview?.dishes.find((d) => d.id === dishId) ?? null;
  const stallId = dish?.stallId ?? params.get('stall') ?? '';
  const stall = overview?.stalls.find((s) => s.id === stallId);
  const reload = async () => { await refresh(); setReloads((n) => n + 1); };

  if (!stall || (dishId !== undefined && !dish)) {
    return (
      <AdminShell title="Sửa món" back>
        <p role="alert" className="text-sm font-bold text-primary">{dishId === undefined ? 'Không tìm thấy quán này.' : 'Không tìm thấy món này.'}</p>
      </AdminShell>
    );
  }
  return (
    <AdminShell title={dish ? `${dish.nameVi} – ${stall.name}` : `Thêm món – ${stall.name}`} back>
      <DishForm key={`${dishId ?? 'new'}-${String(reloads)}`} dish={dish} stallId={stall.id} onReload={dish ? () => { void reload(); } : undefined} />
    </AdminShell>
  );
}

function DishForm({ dish, stallId, onReload }: { dish: AdminDish | null; stallId: string; onReload?: () => void }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const refresh = useAdmin((s) => s.refresh);
  const correction = useAdmin((s) => s.overview?.corrections.find((c) => c.id === params.get('correction') && c.status === 'pending'));
  const today = vnDate(useAdminNow());
  const [form, setForm] = useState(() => toForm(dish, today));
  const [stamp, setStamp] = useState(dish?.updatedAt ?? '');
  const set = <K extends keyof DishForm>(key: K, value: DishForm[K]) => { setForm((f) => ({ ...f, [key]: value })); };

  const save = useSave<Dish>({
    validate: () => validateDish(toDoc(form, dish?.id ?? 'new', stallId, dish)),
    send: async (doc) => {
      if (!dish) {
        await createDish(doc);
        await refresh();
        void navigate(`/admin/stalls/${encodeURIComponent(stallId)}`, { state: { saved: true } });
        return;
      }
      const saved = await saveDish(doc, { expectedUpdatedAt: stamp, ...(correction ? { resolvesCorrectionId: correction.id } : {}) });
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
      <TextField label="Tên món (VI)" value={form.nameVi} error={e('nameVi')} onChange={(v) => { set('nameVi', v); }} />
      <TextField label="Cách đọc" value={form.sayIt} error={e('sayIt')} onChange={(v) => { set('sayIt', v); }} />
      <TextField label="Mô tả (EN)" value={form.desc.en} error={e('desc.en')} onChange={(v) => { set('desc', { ...form.desc, en: v }); }} />
      <TextField label="Mô tả (VI)" value={form.desc.vi} error={e('desc.vi')} onChange={(v) => { set('desc', { ...form.desc, vi: v }); }} />
      <TextField label="Giá từ (nghìn đồng)" inputMode="numeric" value={form.min} error={e('price.min')} onChange={(v) => { set('min', v); }} />
      <TextField label="Giá đến (nghìn đồng)" inputMode="numeric" value={form.max} error={e('price.max')} onChange={(v) => { set('max', v); }} />
      <TextField label="Ngày ghi giá" type="date" value={form.priceDate} error={e('price.confirmedOn')} onChange={(v) => { set('priceDate', v); }} />
      <TextField label="Nguồn giá" value={form.source} error={e('price.source')} onChange={(v) => { set('source', v); }} />
      <SelectField label="Độ cay (0–3)" value={form.spice} options={SPICE} error={e('spice')} onChange={(v) => { set('spice', v); }} />
      <PairList label="Nguyên liệu" items={form.ingredients} errors={errors} path="ingredients" make={() => ({ vi: '', en: '' })} onChange={(v) => { set('ingredients', v); }} />
      <SubstanceGroup legend="Có chứa" value={form.contains} onChange={(v) => { set('contains', v); }} />
      <SubstanceGroup legend="Có thể có" value={form.mayContain} onChange={(v) => { set('mayContain', v); }} />
      <SubstanceGroup legend="Bỏ ra được" value={form.removable} onChange={(v) => { set('removable', v); }} />
      <PairList label="Tuỳ chọn khi gọi" items={form.options} errors={errors} path="options" make={() => ({ id: '', vi: '', en: '' })} onChange={(v) => { set('options', v); }} />
      <SelectField label="Bán khi nào" value={form.availability} options={AVAILABILITY} error={e('availability')} onChange={(v) => { set('availability', v); }} />
      <TextField label="Ngày quán xác nhận" type="date" value={form.vendorConfirmedOn} error={e('vendorConfirmedOn')} onChange={(v) => { set('vendorConfirmedOn', v); }} />
      <TextField label="Ngày Hội kiểm tra" type="date" value={form.associationVerifiedOn} error={e('associationVerifiedOn')} onChange={(v) => { set('associationVerifiedOn', v); }} />
      <p className="text-sm text-muted-foreground">
        {dish?.stallConfirmedOn !== undefined
          ? `Chủ quán tự xác nhận thành phần trên điện thoại ngày ${dish.stallConfirmedOn.split('-').reverse().join('/')}. Sửa thành phần, “có thể có”, “bỏ ra được” hay ngày bán thì quán phải xác nhận lại.`
          : 'Chủ quán chưa tự xác nhận thành phần trên trang /vendor.'}
      </p>
      <PairList label="Cách ăn" items={form.howToEat} errors={errors} path="howToEat" order={['en', 'vi']} make={() => ({ en: '', vi: '' })} onChange={(v) => { set('howToEat', v); }} />
      <PhotoFields value={form.photo} errors={errors} allowLogo={false} today={today} onChange={(v) => { set('photo', v); }} />
      <CheckField label="Đang hiển thị cho khách" checked={form.listed} onChange={(v) => { set('listed', v); }} />
      <SaveBar save={save} known={KNOWN} onReload={onReload} />
    </form>
  );
}
