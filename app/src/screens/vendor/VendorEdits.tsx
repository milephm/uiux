import { useState } from 'react';
import type { FormEvent } from 'react';
import { Clock, ShieldCheck, Tag } from 'lucide-react';
import { ApiFailure, sendVendorChange, setVendorHours, setVendorPrice } from '../../api/client';
import { parsePriceInput, priceInputText } from '../../domain/vendorEdit';
import { vnTime } from '../../domain/time';
import type { VendorDish, VendorMe } from '../../shared/api';
import { Button } from '../../ui/Button';

// What a vendor can change from the phone (note B5): price and hours go live at once; ingredients and diet wait for the
// association, because an allergic visitor relies on them.

const BOX = 'outline-sun min-h-12 rounded-[1rem] border-2 border-border bg-card px-3 text-xl font-bold text-foreground aria-invalid:border-primary';
const GENERIC_ERROR = 'Chưa lưu được. Thử lại sau.';
const errorText = (e: unknown): string => (e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
const LIMIT = 500;

type Said = { ok: boolean; text: string } | null;

function Note({ said }: { said: Said }) {
  if (!said) return null;
  return said.ok
    ? <p role="status" className="rounded-xl bg-ok-tint p-3 text-base leading-6 font-bold">{said.text}</p>
    : <p role="alert" className="rounded-xl bg-danger-tint p-3 text-base leading-6 font-bold text-primary">{said.text}</p>;
}

function PriceRow({ dish, disabled, onSaved }: { dish: VendorDish; disabled: boolean; onSaved: (text: string) => Promise<void> }) {
  const [text, setText] = useState(priceInputText(dish.price));
  const [said, setSaid] = useState<Said>(null);
  const [busy, setBusy] = useState(false);
  const id = `price-${dish.id}`;
  const parsed = parsePriceInput(text);
  const unchanged = parsed !== null && parsed.min === dish.price.min && parsed.max === dish.price.max;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed) {
      setSaid({ ok: false, text: 'Ghi giá bằng số nghìn đồng, ví dụ 50 hoặc 50-65.' });
      return;
    }
    setBusy(true);
    setSaid(null);
    try {
      const res = await setVendorPrice(dish.id, parsed);
      await onSaved(`Đã lưu: ${res.dish.nameVi} ${priceInputText(res.dish.price)} nghìn. Khách thấy ngay.`);
    } catch (err) {
      setSaid({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li>
      <form className="flex flex-col gap-1.5" onSubmit={(e) => { void save(e); }}>
        <label htmlFor={id} className="text-lg font-extrabold">{dish.nameVi}</label>
        <div className="flex items-center gap-2">
          <input id={id} className={`${BOX} w-32`} inputMode="numeric" autoComplete="off" value={text}
            aria-invalid={text.trim() !== '' && parsed === null} aria-describedby={`${id}-unit`}
            onChange={(e) => { setText(e.target.value); setSaid(null); }} />
          <span id={`${id}-unit`} className="text-base font-bold">nghìn đồng</span>
          <Button type="submit" className="ml-auto" disabled={disabled || busy || unchanged}>Lưu</Button>
        </div>
        <Note said={said} />
      </form>
    </li>
  );
}

export function VendorEdits({ me, disabled, reload }: { me: VendorMe; disabled: boolean; reload: () => Promise<void> }) {
  const dishes = me.dishes ?? [];
  const [saved, setSaved] = useState<string | null>(null);
  const [opens, setOpens] = useState(me.stall.pattern.opens);
  const [ends, setEnds] = useState(me.stall.pattern.usuallyEndsBy);
  const [hoursSaid, setHoursSaid] = useState<Said>(null);
  const [dishId, setDishId] = useState('');
  const [change, setChange] = useState('');
  const [changeSaid, setChangeSaid] = useState<Said>(null);
  const [busy, setBusy] = useState(false);
  const dishName = (id?: string) => dishes.find((d) => d.id === id)?.nameVi;

  const priceSaved = async (text: string) => {
    setSaved(text);
    await reload();
  };

  const saveHours = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setHoursSaid(null);
    try {
      const res = await setVendorHours(opens, ends);
      setHoursSaid({ ok: true, text: `Đã lưu: mở ${res.stall.pattern.opens}, thường hết ${res.stall.pattern.usuallyEndsBy}. Khách thấy ngay.` });
      await reload();
    } catch (err) {
      setHoursSaid({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const sendChange = async (e: FormEvent) => {
    e.preventDefault();
    if (change.trim() === '') return;
    setBusy(true);
    setChangeSaid(null);
    try {
      await sendVendorChange(change.trim(), dishId === '' ? undefined : dishId);
      setChange('');
      setChangeSaid({ ok: true, text: 'Đã gửi Hội. Hội kiểm tra rồi mới sửa cho khách thấy.' });
      await reload();
    } catch (err) {
      setChangeSaid({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const hoursUnchanged = opens === me.stall.pattern.opens && ends === me.stall.pattern.usuallyEndsBy;
  return (
    <div className="flex flex-col gap-5">
      {dishes.length > 0 && (
        <section aria-labelledby="edit-price" className="outline-sun flex flex-col gap-3 rounded-[1.5rem] bg-band p-4">
          <h2 id="edit-price" className="flex items-center gap-2 text-xl font-black"><Tag size={22} aria-hidden="true" />Giá món</h2>
          <p className="-mt-2 text-base">Sửa là khách thấy ngay. Giá nhiều mức thì ghi 50-65.</p>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {dishes.map((d) => <PriceRow key={`${d.id}:${priceInputText(d.price)}`} dish={d} disabled={disabled} onSaved={priceSaved} />)}
          </ul>
          {saved !== null && <p role="status" className="rounded-xl bg-ok-tint p-3 text-base leading-6 font-bold">{saved}</p>}
        </section>
      )}

      <form aria-labelledby="edit-hours" className="outline-sun flex flex-col gap-3 rounded-[1.5rem] bg-band p-4" onSubmit={(e) => { void saveHours(e); }}>
        <h2 id="edit-hours" className="flex items-center gap-2 text-xl font-black"><Clock size={22} aria-hidden="true" />Giờ bán</h2>
        <p className="-mt-2 text-base">Sửa là khách thấy ngay.</p>
        {/* One field per row on a phone: a 12-hour clock ("10:30 AM") does not fit in half the width at this size. */}
        <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
          <label className="flex flex-col gap-1 text-base font-bold">Mở lúc
            <input type="time" className={BOX} value={opens} onChange={(e) => { setOpens(e.target.value); setHoursSaid(null); }} />
          </label>
          <label className="flex flex-col gap-1 text-base font-bold">Thường hết lúc
            <input type="time" className={BOX} value={ends} onChange={(e) => { setEnds(e.target.value); setHoursSaid(null); }} />
          </label>
        </div>
        <Button type="submit" disabled={disabled || busy || hoursUnchanged}>Lưu giờ bán</Button>
        <Note said={hoursSaid} />
      </form>

      <form aria-labelledby="edit-change" className="outline-sun flex flex-col gap-3 rounded-[1.5rem] bg-band p-4" onSubmit={(e) => { void sendChange(e); }}>
        <h2 id="edit-change" className="flex items-center gap-2 text-xl font-black"><ShieldCheck size={22} aria-hidden="true" />Thành phần, món chay, dị ứng</h2>
        <p className="-mt-2 text-base">Khách dị ứng dựa vào thông tin này, nên Hội kiểm tra trước rồi mới sửa.</p>
        {dishes.length > 0 && (
          <label className="flex flex-col gap-1 text-base font-bold">Món
            <select className={BOX} value={dishId} onChange={(e) => setDishId(e.target.value)}>
              <option value="">Cả quán / chưa chọn món</option>
              {dishes.map((d) => <option key={d.id} value={d.id}>{d.nameVi}</option>)}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-base font-bold">Cần sửa gì
          <textarea className={`${BOX} min-h-24 py-2 text-lg font-normal`} maxLength={LIMIT} value={change}
            placeholder="Ví dụ: nước dùng giờ có thêm tôm" onChange={(e) => { setChange(e.target.value); setChangeSaid(null); }} />
        </label>
        <Button type="submit" disabled={disabled || busy || change.trim() === ''}>Gửi Hội duyệt</Button>
        <Note said={changeSaid} />
        {(me.pending ?? []).length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-base font-extrabold">Đang chờ Hội duyệt</h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {(me.pending ?? []).map((p) => (
                <li key={p.id} className="rounded-[1rem] bg-card px-3 py-2 text-base leading-6">
                  <span>{dishName(p.dishId) ? `${dishName(p.dishId) ?? ''}: ${p.text}` : p.text}</span>
                  <span className="block text-sm text-muted-foreground">{`Gửi lúc ${vnTime(new Date(p.createdAt))}`}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </div>
  );
}
