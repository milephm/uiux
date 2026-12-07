import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useT } from '../i18n';

/** A round button that stays readable on top of a photo. */
export const ON_PHOTO_BTN = 'grid size-11 place-items-center rounded-full bg-card text-foreground shadow-float';

/**
 * The top of a screen: a back button and the title.
 * `overPhoto` lays the back button (left) and `children` (right) over a cover photo and renders no title;
 * the page shows its own heading below the photo.
 * `backLabel` overrides the announced back control, for the Vietnamese-only screens.
 */
export function ScreenHeader({ title, back = false, titleLang, backLabel, overPhoto = false, children }: {
  title?: string; back?: boolean; titleLang?: 'vi'; backLabel?: string; overPhoto?: boolean; children?: ReactNode;
}) {
  const tr = useT();
  const navigate = useNavigate();
  // A page opened directly (new tab, typed address) has nothing to go back to: go Home, not out of the app.
  const first = useLocation().key === 'default';
  const backButton = back && (
    <button type="button" aria-label={backLabel ?? tr('ui.back')} onClick={() => (first ? navigate('/') : navigate(-1))}
      className={overPhoto ? ON_PHOTO_BTN : 'grid size-12 shrink-0 place-items-center rounded-full bg-band hover:bg-border'}>
      <ChevronLeft size={24} aria-hidden="true" />
    </button>
  );
  if (overPhoto) {
    return (
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
        {backButton || <span />}
        <div className="flex items-center gap-2">{children}</div>
      </header>
    );
  }
  return (
    <header className="screen-header flex min-h-14 items-center gap-1">
      {backButton}
      <h1 className="flex-1 text-[1.75rem] leading-tight font-black tracking-tight" lang={titleLang}>{title}</h1>
      {children}
    </header>
  );
}
