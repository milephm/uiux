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
    <Link to={`/dish/${dish.id}`} className="flex w-32 shrink-0 flex-col text-foreground no-underline">
      <span className="relative block">
        <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
          className="outline-sun size-32 rounded-xl" />
        <span className="absolute bottom-1.5 left-1.5"><FitBadge dish={dish} onPhoto /></span>
      </span>
      <span className="mt-1.5 text-sm leading-5 font-bold" lang="vi">{dish.nameVi}</span>
      <span className="text-xs leading-4 text-muted-foreground">
        {stall ? <><span lang="vi">{stall.name}</span>{` · ${price}`}</> : price}
      </span>
    </Link>
  );
}
