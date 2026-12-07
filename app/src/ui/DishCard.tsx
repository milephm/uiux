import { Link } from 'react-router-dom';
import type { Dish } from '../domain/types';
import { useStall } from '../state/catalog';
import { useSettings } from '../state/stores';
import { DishArt } from './DishArt';
import { FitBadge } from './FitBadge';
import { formatPrice } from './format';
import { Photo } from './Photo';
import { StatusLine } from './StatusLine';

/**
 * A dish with its description, for a horizontal list.
 * `row`: a compact row across the page with the stall's status, for search results.
 */
export function DishCard({ dish, row = false }: { dish: Dish; row?: boolean }) {
  const lang = useSettings((s) => s.lang);
  const stall = useStall(dish.stallId);
  if (row) {
    return (
      <Link to={`/dish/${dish.id}`} className="flex items-center gap-3.5 border-b border-border py-3 text-foreground no-underline sun:border-b-2">
        <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
          className="outline-sun size-19 shrink-0 rounded-full shadow-[0_6px_14px_rgb(0_0_0/0.12)]" />
        <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
          <span className="text-[0.9375rem] leading-5 font-bold" lang="vi">{dish.nameVi}</span>
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">{formatPrice(dish.price)}</span>
            <FitBadge dish={dish} />
          </span>
          {stall && <span className="text-[0.8125rem] leading-5 text-muted-foreground" lang="vi">{stall.name}</span>}
          {stall && <StatusLine stall={stall} />}
        </span>
      </Link>
    );
  }
  return (
    <Link to={`/dish/${dish.id}`} className="flex w-44 shrink-0 flex-col text-foreground no-underline">
      <span className="relative block">
        <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
          className="outline-sun h-28 w-full rounded-[1.5rem]" />
        <span className="absolute bottom-1.5 left-1.5"><FitBadge dish={dish} onPhoto /></span>
      </span>
      <span className="mt-1.5 text-[0.9375rem] leading-5 font-bold" lang="vi">{dish.nameVi}</span>
      <span className="text-[0.8125rem] leading-5 text-muted-foreground">{dish.desc[lang]}</span>
      <span className="mt-0.5 text-sm font-bold">{formatPrice(dish.price)}</span>
      {stall && <span className="text-[0.8125rem] leading-5 text-muted-foreground" lang="vi">{stall.name}</span>}
    </Link>
  );
}
