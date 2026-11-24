import type { ReactNode } from 'react';
import { TriangleAlert, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useT } from '../i18n';

/**
 * The part of V6/V7 the vendor reads: Vietnamese only, no photo, rotates 180° when flipped.
 * Its page carries `paper` (theme.css), so the card and everything around it is light in every mode.
 */
export function VendorCard({ flipped, children }: { flipped: boolean; children: ReactNode }) {
  return (
    <div data-testid="vendor-area" lang="vi"
      className={`flex flex-col gap-4 rounded-2xl border-2 border-foreground bg-paper p-4 text-paper-ink transition-transform duration-400 [overflow-wrap:anywhere] motion-reduce:transition-none${flipped ? ' flipped rotate-180' : ''}`}>
      {children}
    </div>
  );
}

export function VendorWarning({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-primary p-4 text-primary-foreground [&>svg]:shrink-0">
      <TriangleAlert size={40} aria-hidden="true" />
      <div>
        <p className="text-2xl leading-[1.875rem] font-extrabold">{title}</p>
        <p className="text-2xl leading-[1.875rem]">{body}</p>
      </div>
    </div>
  );
}

/** Small English top bar of V6/V7: close and stall name. */
export function CardTopBar({ stallName, fallback }: { stallName?: string; fallback: string }) {
  const tr = useT();
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <header className="flex flex-wrap items-center gap-2 text-sm">
      <button type="button" className="grid size-11 place-items-center" aria-label={tr('ui.close')} onClick={() => (location.key !== 'default' ? navigate(-1) : navigate(fallback, { replace: true }))}>
        <X size={24} aria-hidden="true" />
      </button>
      <span className="flex-[1_1_40%] font-bold" lang="vi">{stallName ?? ''}</span>
    </header>
  );
}
