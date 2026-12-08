import type { ReactNode } from 'react';
import { ChevronLeft, RotateCw, TriangleAlert, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useT } from '../i18n';

/**
 * The part of V6/V7 the vendor reads: Vietnamese only, no photo, rotates 180° when flipped.
 * Its page carries `paper` (theme.css), so the card and everything around it is light in every mode.
 */
export function VendorCard({ flipped, children }: { flipped: boolean; children: ReactNode }) {
  return (
    <div data-testid="vendor-area" lang="vi"
      className={`flex flex-col gap-5 rounded-[1.75rem] border-[3px] border-foreground bg-paper p-5 text-paper-ink transition-transform duration-400 [overflow-wrap:anywhere] motion-reduce:transition-none${flipped ? ' flipped rotate-180' : ''}`}>
      {children}
    </div>
  );
}

export function VendorWarning({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[1.5rem] bg-primary p-4 text-primary-foreground [&>svg]:shrink-0">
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
    <header className="flex flex-wrap items-center gap-2 rounded-full bg-night py-1 pr-5 pl-1 text-sm text-night-foreground">
      <button type="button" className="grid size-11 place-items-center rounded-full bg-night-foreground text-night" aria-label={tr('ui.close')} onClick={() => (location.key !== 'default' ? navigate(-1) : navigate(fallback, { replace: true }))}>
        <X size={24} aria-hidden="true" />
      </button>
      <span className="flex-[1_1_40%] text-base font-extrabold" lang="vi">{stallName ?? ''}</span>
    </header>
  );
}

/** The dark bar over the order card: Done on the left, what to do in the middle, Flip on the right. */
export function TurnBar({ title, fallback, onFlip }: { title: string; fallback: string; onFlip: () => void }) {
  const tr = useT();
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <header data-testid="turn-bar" className="flex items-center gap-2 rounded-full bg-night p-1.5 text-night-foreground">
      <button type="button" onClick={() => (location.key !== 'default' ? navigate(-1) : navigate(fallback))}
        className="outline-sun inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full pr-3 pl-2 text-base font-extrabold">
        <ChevronLeft size={20} aria-hidden="true" />{tr('card.doneBar')}
      </button>
      <span className="min-w-0 flex-1 text-center text-xs leading-4 font-extrabold text-pop">{title}</span>
      <button type="button" onClick={onFlip}
        className="outline-sun inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-night-foreground px-4 text-sm font-extrabold">
        {tr('card.flipShort')}<RotateCw size={16} aria-hidden="true" />
      </button>
    </header>
  );
}
