import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { ApiFailure, sendRegistration } from '../../api/client';
import { FOOD_KIND_IDS, FOOD_KIND_INFO } from '../../domain/foodKinds';
import type { FoodKind } from '../../domain/types';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { ScreenHeader } from '../../ui/ScreenHeader';

const GENERIC_ERROR = 'Chưa gửi được. Thử lại sau.';
const INPUT = 'outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary';

type Field = 'stallName' | 'ownerName' | 'phone' | 'address' | 'foodKind' | 'hours' | 'consentListing';

/** A labelled control whose error is announced with it. */
function Labelled({ label, error, children }: { label: string; error: string | undefined; children: (p: { id: string; invalid: true | undefined; describedBy: string | undefined }) => ReactNode }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1 text-sm font-semibold">
      <label htmlFor={id}>{label}</label>
      {children({ id, invalid: error === undefined ? undefined : true, describedBy: error === undefined ? undefined : errorId })}
      {error !== undefined && <p id={errorId} className="text-sm font-bold text-primary">{error}</p>}
    </div>
  );
}

export default function VendorRegister() {
  const [form, setForm] = useState({ stallName: '', ownerName: '', phone: '', address: '', hours: '' });
  const [foodKind, setFoodKind] = useState<FoodKind>('noodles');
  const [consent, setConsent] = useState(false);
  const [photos, setPhotos] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const consentId = useId();
  const photosId = useId();

  const text = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await sendRegistration({ ...form, foodKind, consentListing: consent, allowOwnerPhotos: photos });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiFailure && Object.keys(err.fields).length > 0) setErrors(err.fields as Partial<Record<Field, string>>);
      else setFormError(err instanceof ApiFailure && err.code !== 'network' ? err.message : GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const shell = 'mx-auto w-full max-w-[30rem] p-4 flex flex-col gap-4 text-[max(18px,1rem)]';
  if (sent) {
    return (
      <main className={shell} lang="vi">
        <ScreenHeader title="Đã nhận đăng ký" />
        <div role="status" className="outline-sun flex flex-col gap-2 rounded-2xl bg-ok-tint p-4">
          <p className="font-bold">Cảm ơn cô chú. StreetBite đã nhận đăng ký của quán {form.stallName.trim()}.</p>
          <p>Hội sẽ gọi lại trong vài ngày để xác nhận. Khi Hội duyệt, quán sẽ được thêm vào StreetBite và Hội sẽ đưa mã PIN để cô chú nhắn tình trạng quán.</p>
        </div>
        <ButtonLink to="/vendor">Về trang chủ quán</ButtonLink>
      </main>
    );
  }

  return (
    <main className={shell} lang="vi">
      <ScreenHeader title="Đăng ký quán" back backLabel="Quay lại" titleLang="vi" />
      <p>Điền thông tin dưới đây để quán được hiện trên StreetBite cho khách nước ngoài tìm đến. Hội sẽ gọi lại để xác nhận.</p>
      <form className="flex flex-col gap-4" noValidate onSubmit={(e) => { void submit(e); }}>
        <Labelled label="Tên quán" error={errors.stallName}>
          {(p) => <input id={p.id} className={INPUT} autoComplete="organization" required aria-invalid={p.invalid} aria-describedby={p.describedBy} value={form.stallName} onChange={(e) => { text('stallName')(e.target.value); }} />}
        </Labelled>
        <Labelled label="Tên chủ quán" error={errors.ownerName}>
          {(p) => <input id={p.id} className={INPUT} autoComplete="name" required aria-invalid={p.invalid} aria-describedby={p.describedBy} value={form.ownerName} onChange={(e) => { text('ownerName')(e.target.value); }} />}
        </Labelled>
        <Labelled label="Số điện thoại" error={errors.phone}>
          {(p) => <input id={p.id} className={INPUT} type="tel" inputMode="tel" autoComplete="tel" required aria-invalid={p.invalid} aria-describedby={p.describedBy} value={form.phone} onChange={(e) => { text('phone')(e.target.value); }} />}
        </Labelled>
        <Labelled label="Địa chỉ hoặc chỗ dễ tìm" error={errors.address}>
          {(p) => <input id={p.id} className={INPUT} autoComplete="street-address" required aria-invalid={p.invalid} aria-describedby={p.describedBy} value={form.address} onChange={(e) => { text('address')(e.target.value); }} />}
        </Labelled>
        <Labelled label="Quán bán món gì?" error={errors.foodKind}>
          {(p) => (
            <select id={p.id} className={INPUT} aria-invalid={p.invalid} aria-describedby={p.describedBy} value={foodKind} onChange={(e) => { setFoodKind(e.target.value as FoodKind); }}>
              {FOOD_KIND_IDS.map((k) => <option key={k} value={k}>{FOOD_KIND_INFO[k].vi}</option>)}
            </select>
          )}
        </Labelled>
        <Labelled label="Giờ bán thường ngày" error={errors.hours}>
          {(p) => <input id={p.id} className={INPUT} required placeholder="Ví dụ: 6h đến 11h, nghỉ thứ Hai" aria-invalid={p.invalid} aria-describedby={p.describedBy} value={form.hours} onChange={(e) => { text('hours')(e.target.value); }} />}
        </Labelled>
        <div className="flex flex-col gap-1">
          <label htmlFor={consentId} className="flex min-h-11 items-center gap-2 [&>input]:size-6 [&>input]:shrink-0">
            <input id={consentId} type="checkbox" checked={consent} aria-invalid={errors.consentListing === undefined ? undefined : true}
              aria-describedby={errors.consentListing === undefined ? undefined : `${consentId}-error`}
              onChange={(e) => { setConsent(e.target.checked); setErrors((x) => ({ ...x, consentListing: undefined })); }} />
            <span>Đồng ý cho StreetBite hiển thị quán</span>
          </label>
          {errors.consentListing !== undefined && <p id={`${consentId}-error`} className="text-sm font-bold text-primary">{errors.consentListing}</p>}
        </div>
        <label htmlFor={photosId} className="flex min-h-11 items-center gap-2 [&>input]:size-6 [&>input]:shrink-0">
          <input id={photosId} type="checkbox" checked={photos} onChange={(e) => { setPhotos(e.target.checked); }} />
          <span>Cho phép chụp ảnh chủ quán</span>
        </label>
        {formError && <p role="alert" className="font-bold text-primary">{formError}</p>}
        <Button type="submit" disabled={busy}>Gửi đăng ký</Button>
      </form>
    </main>
  );
}
