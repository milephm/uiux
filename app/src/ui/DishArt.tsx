import type { Dish } from '../domain/types';
import { useStall } from '../state/catalog';
import './ui.css';

/** Flat placeholder drawing on the illustration colour (doc 05 §4). Decorative. */
export function DishArt({ dish }: { dish: Dish }) {
  const shape = useStall(dish.stallId)?.art ?? 'bowl';
  return (
    <div className={`art art--${shape}`} aria-hidden="true">
      <svg viewBox="0 0 64 48" className="art__svg" focusable="false">
        {shape === 'bowl' && (
          <>
            <path d="M8 22h48c0 12-9 20-24 20S8 34 8 22z" className="art__fill" />
            <path d="M22 16c0-4 3-4 3-8M32 16c0-4 3-4 3-8M42 16c0-4 3-4 3-8" className="art__line" />
          </>
        )}
        {shape === 'baguette' && (
          <>
            <rect x="6" y="16" width="52" height="16" rx="8" transform="rotate(-12 32 24)" className="art__fill" />
            <path d="M18 22l4 8M28 20l4 8M38 18l4 8" className="art__line" />
          </>
        )}
        {shape === 'plate' && (
          <>
            <ellipse cx="32" cy="30" rx="24" ry="9" className="art__fill" />
            <ellipse cx="32" cy="29" rx="14" ry="4.5" className="art__line" />
            <path d="M24 28c3-4 7-4 10 0M33 28c3-4 7-4 9 0" className="art__line" />
          </>
        )}
        {shape === 'glass' && (
          <>
            <path d="M20 8h24l-3 32H23z" className="art__fill" />
            <path d="M44 14h5a4 4 0 010 12h-6" className="art__line" />
          </>
        )}
      </svg>
    </div>
  );
}
