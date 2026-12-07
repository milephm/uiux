import { Link } from 'react-router-dom';
import type { Dish } from '../domain/types';
import { useStall } from '../state/catalog';
import { DishArt } from './DishArt';
import { FitBadge } from './FitBadge';
import { formatPrice } from './format';
import { Photo } from './Photo';

/** A dish as a square photo tile with its fit label on the photo, then its name, stall and price. */
export function DishTile({ dish }: { dish: Dish }) {
  const stall = useStall(dish.stallId);
  const price = formatPrice(dish.price);
  return (
    <Link to={`/dish/${dish.id}`} className="flex w-28 shrink-0 flex-col items-center text-foreground no-underline">
      <span className="relative block">
        <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
          className="outline-sun plate size-24 border-4" />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2"><FitBadge dish={dish} onPhoto /></span>
      </span>
      <span className="mt-2.5 text-center text-sm leading-5 font-extrabold" lang="vi">{dish.nameVi}</span>
      <span className="text-center text-xs leading-4 text-muted-foreground">
        {stall ? <><span lang="vi">{stall.name}</span>{` · ${price}`}</> : price}
      </span>
    </Link>
  );
}
