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
 * The dish at the top of Home: a turmeric-yellow card with the dish on a round plate that spills off its edge,
 * with the meal of the hour, its name, its stall, its price and its fit. The whole card opens the dish.
 */
export function HeroDish({ dish, meal }: { dish: Dish; meal: Meal }) {
  const tr = useT();
  const stall = useStall(dish.stallId);
  return (
    <Link to={`/dish/${dish.id}`} data-testid="hero-dish"
      className="outline-sun pop-swoosh relative flex min-h-[10.5rem] overflow-hidden rounded-[1.75rem] p-5 no-underline">
      <span className="relative z-10 flex w-[58%] flex-col items-start gap-1.5">
        <span className="text-[0.6875rem] leading-4 font-extrabold tracking-wider text-[#6B4200] uppercase sun:text-foreground">
          {tr('home.heroLabel', { meal: tr(`home.meal.${meal}` as TKey) })}
        </span>
        <span className="text-[1.625rem] leading-[1.1] font-black tracking-tight" lang="vi">{dish.nameVi}</span>
        <span className="text-sm leading-5 font-semibold">
          {stall && <><span lang="vi">{stall.name}</span>{' · '}</>}
          <span className="font-extrabold">{formatPrice(dish.price)}</span>
        </span>
        <span className="mt-1"><FitBadge dish={dish} onPhoto /></span>
      </span>
      <Photo photo={dish.photo} alt={dish.nameVi} size="large" fallback={<DishArt dish={dish} />}
        className="plate absolute top-1/2 -right-10 size-48 -translate-y-1/2" />
    </Link>
  );
}
