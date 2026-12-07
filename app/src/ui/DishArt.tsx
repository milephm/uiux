import type { Dish, StallArt } from '../domain/types';
import { useStall } from '../state/catalog';

const FILL = 'fill-card stroke-foreground stroke-2 [stroke-linejoin:round]';
const LINE = 'fill-none stroke-foreground stroke-2 [stroke-linecap:round]';

/** The flat placeholder drawing, used wherever a photo is absent or does not load. Decorative. */
function Art({ shape }: { shape: StallArt }) {
  return (
    <span className="grid size-full place-items-center bg-[radial-gradient(circle_at_50%_45%,var(--pop-tint)_0,var(--pop-tint)_52%,var(--art)_53%)]" data-art={shape} aria-hidden="true">
      <svg viewBox="0 0 64 48" className="max-h-[80%] w-[64%]" focusable="false">
        {shape === 'bowl' && (
          <>
            <path d="M8 22h48c0 12-9 20-24 20S8 34 8 22z" className={FILL} />
            <path d="M22 16c0-4 3-4 3-8M32 16c0-4 3-4 3-8M42 16c0-4 3-4 3-8" className={LINE} />
          </>
        )}
        {shape === 'baguette' && (
          <>
            <rect x="6" y="16" width="52" height="16" rx="8" transform="rotate(-12 32 24)" className={FILL} />
            <path d="M18 22l4 8M28 20l4 8M38 18l4 8" className={LINE} />
          </>
        )}
        {shape === 'plate' && (
          <>
            <ellipse cx="32" cy="30" rx="24" ry="9" className={FILL} />
            <ellipse cx="32" cy="29" rx="14" ry="4.5" className={LINE} />
            <path d="M24 28c3-4 7-4 10 0M33 28c3-4 7-4 9 0" className={LINE} />
          </>
        )}
        {shape === 'glass' && (
          <>
            <path d="M20 8h24l-3 32H23z" className={FILL} />
            <path d="M44 14h5a4 4 0 010 12h-6" className={LINE} />
          </>
        )}
      </svg>
    </span>
  );
}

function DishDrawing({ dish }: { dish: Dish }) {
  return <Art shape={useStall(dish.stallId)?.art ?? 'bowl'} />;
}

/** The drawing for a dish (its stall's art) or, with `art`, for a stall itself. */
export function DishArt(props: { dish: Dish } | { art: StallArt }) {
  return 'art' in props ? <Art shape={props.art} /> : <DishDrawing dish={props.dish} />;
}
