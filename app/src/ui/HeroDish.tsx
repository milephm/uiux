import { Link } from 'react-router-dom';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import type { TKey } from '../i18n';
import { useStall } from '../state/catalog';
import { DishArt } from './DishArt';
import { FitBadge } from './FitBadge';
import { formatPrice } from './format';
import { Photo } from './Photo';

export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner';

/**
 * The dish at the top of Home: its photo across the screen, with the meal of the hour, its name,
 * its stall, its price and its fit over the photo. The whole block opens the dish.
 * It grows with its text; the top is left free for the header that Home lays over it.
 */
export function HeroDish({ dish, meal }: { dish: Dish; meal: Meal }) {
  const tr = useT();
  const stall = useStall(dish.stallId);
  return (
    <Link to={`/dish/${dish.id}`} data-testid="hero-dish"
      className="relative flex min-h-[15.5rem] flex-col justify-end text-overlay-foreground no-underline">
      <Photo photo={dish.photo} alt={dish.nameVi} size="large" fallback={<DishArt dish={dish} />}
        className="absolute inset-0 size-full" />
      {/* Makes the text readable on any photo: a gradient, or a solid panel in sun mode. */}
      <span className="absolute inset-0 bg-linear-to-b from-black/60 via-black/10 to-black/85 sun:hidden" aria-hidden="true" />
      <span className="relative flex flex-col items-start gap-1 px-4 pt-20 pb-10 sun:bg-overlay sun:pt-3">
        <span className="text-[0.6875rem] leading-4 font-bold tracking-wider uppercase">
          {tr('home.heroLabel', { meal: tr(`home.meal.${meal}` as TKey) })}
        </span>
        <span className="text-[1.625rem] leading-tight font-extrabold tracking-tight" lang="vi">{dish.nameVi}</span>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span>
            {stall && <><span lang="vi">{stall.name}</span>{' · '}</>}
            <span className="font-bold">{formatPrice(dish.price)}</span>
          </span>
          <FitBadge dish={dish} onPhoto />
        </span>
      </span>
    </Link>
  );
}
