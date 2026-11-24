import { useState } from 'react';
import type { Photo as PhotoData } from '../../domain/types';
import { Photo } from '../../ui/Photo';
import { errorOf } from './fieldErrors';
import type { FieldErrors } from './fieldErrors';
import { CheckField, TextField } from './fields';

/**
 * The "Ảnh" group of the stall and dish editors: the address of the picture, where it came from and when.
 * There is no upload: the address is one of our own files under /photos/ or an https address.
 * Emptying the address removes the photo. A new address drops the old thumbnail and width, which
 * belonged to the old picture, and is dated `today`.
 */
export function PhotoFields({ value, onChange, errors, allowLogo, today }: {
  value: PhotoData | undefined; onChange: (photo: PhotoData | undefined) => void;
  errors: FieldErrors; allowLogo: boolean; today: string;
}) {
  const e = (path: string) => errorOf(errors, `photo.${path}`);
  // What the group held last, so that clearing the address to type another one does not lose the source.
  const [last, setLast] = useState(value);
  const set = (patch: Partial<PhotoData>) => { if (value) onChange({ ...value, ...patch }); };
  const setAddress = (src: string) => {
    if (src.trim() === '') { if (value) setLast(value); onChange(undefined); return; }
    const { thumb: _thumb, width: _width, ...kept } = value ?? last ?? { source: '' };
    onChange({ ...kept, src, fetchedOn: today });
  };
  const setKind = (logo: boolean) => {
    if (!value) return;
    const { kind: _kind, ...rest } = value;
    onChange(logo ? { ...rest, kind: 'logo' } : rest);
  };
  return (
    <fieldset className="outline-sun col-span-full m-0 flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 [&>legend]:px-2 [&>legend]:font-bold">
      <legend>Ảnh</legend>
      <div className="flex flex-wrap items-start gap-3">
        {value && (
          <Photo photo={value} alt="Xem trước ảnh" size="thumb" className="outline-sun size-24 shrink-0 rounded-xl"
            fallback={<span className="grid size-full place-items-center p-2 text-center text-xs text-muted-foreground">Không tải được ảnh</span>} />
        )}
        <div className="flex min-w-60 flex-1 flex-col gap-3">
          <TextField label="Địa chỉ ảnh" hint="Bắt đầu bằng https:// hoặc /photos/. Để trống nếu không có ảnh."
            value={value?.src ?? ''} error={e('src')} onChange={setAddress} />
          <TextField label="Nguồn" hint="Ví dụ: beFood, trang của quán" value={value?.source ?? ''} error={e('source')}
            onChange={(source) => { set({ source }); }} />
        </div>
      </div>
      {value && (
        <>
          <TextField label="Trang nguồn" hint="Địa chỉ trang có ảnh này (không bắt buộc)." value={value.sourceUrl ?? ''} error={e('sourceUrl')}
            onChange={(sourceUrl) => {
              const { sourceUrl: _old, ...rest } = value;
              onChange(sourceUrl.trim() === '' ? rest : { ...rest, sourceUrl });
            }} />
          <TextField label="Ngày lấy ảnh" type="date" value={value.fetchedOn} error={e('fetchedOn')} onChange={(fetchedOn) => { set({ fetchedOn }); }} />
          {allowLogo && <CheckField label="Đây là logo" checked={value.kind === 'logo'} onChange={setKind} />}
        </>
      )}
    </fieldset>
  );
}
