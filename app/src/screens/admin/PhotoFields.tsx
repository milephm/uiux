import { useId, useRef, useState } from 'react';
import { ApiFailure, uploadPhoto } from '../../api/client';
import type { Photo as PhotoData } from '../../domain/types';
import { Photo } from '../../ui/Photo';
import { errorOf } from './fieldErrors';
import type { FieldErrors } from './fieldErrors';
import { CheckField, TextField } from './fields';
import { resizePhoto } from './resizePhoto';

const UPLOAD_SOURCE = 'Hội tải lên';

/**
 * The "Ảnh" group of the stall and dish editors: a picture to upload (shrunk in the browser to a thumb and
 * a large image, both stored by the server), or the address of one (our own file under /photos/ or an https
 * address), where it came from and when. An upload only fills the fields; the editor's Lưu saves them.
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
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file || busy) return;
    setDone(null); setProblem(null);
    if (!file.type.startsWith('image/')) { setProblem('Đây không phải là ảnh. Chọn tệp JPEG, PNG hoặc WebP.'); return; }
    try {
      setBusy('Đang thu nhỏ ảnh…');
      const { thumb, large } = await resizePhoto(file);
      setBusy('Đang tải ảnh nhỏ lên…');
      const t = await uploadPhoto('thumb', thumb.blob, thumb.width, thumb.height);
      setBusy('Đang tải ảnh lớn lên…');
      const l = await uploadPhoto('large', large.blob, large.width, large.height);
      const { sourceUrl: _sourceUrl, ...kept } = value ?? last ?? { source: '' };
      onChange({ ...kept, src: l.url, thumb: t.url, width: large.width, source: UPLOAD_SOURCE, fetchedOn: today });
      setDone('Đã tải ảnh lên. Bấm Lưu ở cuối trang để giữ ảnh này.');
    } catch (err) {
      if (err instanceof ApiFailure && err.status === 401) setProblem('Phiên đăng nhập đã hết. Đăng nhập lại rồi tải ảnh lên.');
      else if (err instanceof ApiFailure && err.code !== 'network') setProblem(err.message);
      else if (err instanceof ApiFailure) setProblem('Không gửi được ảnh. Kiểm tra mạng rồi thử lại.');
      else setProblem('Không đọc được ảnh này. Thử ảnh khác (JPEG, PNG hoặc WebP).');
    } finally {
      setBusy(null);
      if (input.current) input.current.value = '';
    }
  };
  const setKind = (logo: boolean) => {
    if (!value) return;
    const { kind: _kind, ...rest } = value;
    onChange(logo ? { ...rest, kind: 'logo' } : rest);
  };
  return (
    <fieldset className="outline-sun col-span-full m-0 flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 [&>legend]:px-2 [&>legend]:font-bold">
      <legend>Ảnh</legend>
      <div
        className={`flex flex-col gap-1 rounded-xl border-2 border-dashed p-3 text-sm font-semibold ${over ? 'border-primary bg-band' : 'border-border'}`}
        onDragOver={(ev) => { ev.preventDefault(); setOver(true); }} onDragLeave={() => { setOver(false); }}
        onDrop={(ev) => { ev.preventDefault(); setOver(false); void upload(ev.dataTransfer.files[0]); }}>
        <label htmlFor={inputId}>Tải ảnh lên</label>
        <input id={inputId} ref={input} type="file" accept="image/*" disabled={busy !== null} aria-describedby={`${inputId}-hint`}
          className="outline-sun min-h-11 min-w-0 text-base font-normal"
          onChange={(ev) => { void upload(ev.target.files?.[0]); }} />
        <p id={`${inputId}-hint`} className="text-sm font-normal text-muted-foreground">
          Chọn ảnh, chụp ảnh bằng điện thoại hoặc kéo ảnh vào đây. Ảnh được thu nhỏ trước khi gửi.
        </p>
        <div role="status" className="text-sm font-normal">
          {busy !== null && <p>{busy}</p>}
          {done !== null && <p className="font-bold">{done}</p>}
        </div>
        {problem !== null && <p role="alert" className="text-sm font-bold text-primary">{problem}</p>}
      </div>
      <p className="text-sm text-muted-foreground">Hoặc nhập địa chỉ ảnh bên dưới.</p>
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
