import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useT } from '../i18n';
import { cn } from '@/lib/utils';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A bottom sheet: a modal dialog that slides over the page and sits above the bottom bar.
 * `footer` stays in view below the content, which scrolls on its own.
 */
export function Sheet({ open, onClose, title, children, footer }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode;
}) {
  const tr = useT();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // Keep the latest onClose without re-running the focus effect when its identity changes.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onCloseRef.current(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      // Keep Tab inside the sheet: wrap from the last control to the first and back.
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) { e.preventDefault(); return; }
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      else if (!panel.current.contains(active)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" data-sheet-backdrop onClick={onClose}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="flex max-h-[85dvh] w-full max-w-[30rem] flex-col rounded-t-2xl bg-card text-card-foreground shadow-float outline-none sun:border-2 sun:border-foreground"
        tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-input" aria-hidden="true" />
        <div className={cn('flex min-h-0 flex-col gap-3 overflow-y-auto px-4 pb-4', !footer && 'pb-[calc(1rem+var(--safe-bottom))]')}>
          {/* Sticky, so Close stays reachable while long content scrolls. */}
          <div className="sticky top-0 z-10 -mx-4 flex items-start justify-between gap-3 bg-card px-4 pt-1 pb-1">
            <h2 id={titleId} className="pt-2 text-xl leading-tight font-extrabold">{title}</h2>
            <button type="button" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-band" aria-label={tr('ui.close')} onClick={onClose}>
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-border p-4 pb-[calc(1rem+var(--safe-bottom))] sun:border-t-2 sun:border-foreground">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
