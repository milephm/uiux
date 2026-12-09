import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useAddToOrder } from '../screens/visitor/useAddToOrder';
import { useSettings } from '../state/stores';
import { DishArt } from './DishArt';
import { FitBadge } from './FitBadge';
import { formatPrice } from './format';
import { Photo } from './Photo';

const noop = () => undefined;

/**
 * A dish on its stall's menu. The row opens the dish; the round + beside it adds one to the order,
 * through the same warnings as "Add to order": a dish that is not for the visitor asks "Add this dish anyway?" first.
 */
export function MenuRow({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const { start, sheets } = useAddToOrder(dish, noop);
  return (
    <div className="flex items-center gap-3 border-b border-border py-3 sun:border-b-2">
      <Link to={`/dish/${dish.id}`} className="flex min-w-0 flex-1 items-center gap-3.5 text-foreground no-underline">
        <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
          className="outline-sun size-18 shrink-0 rounded-full shadow-[0_6px_14px_rgb(0_0_0/0.14)]" />
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="text-base leading-5 font-extrabold" lang="vi">{dish.nameVi}</span>
          <span className="line-clamp-1 w-full text-[0.8125rem] leading-5 text-muted-foreground">
            {dish.desc[lang]} · <span className="font-extrabold text-foreground">{formatPrice(dish.price)}</span>
          </span>
          <FitBadge dish={dish} showReason />
        </span>
      </Link>
      <button type="button" aria-label={tr('menu.add', { name: dish.nameVi })} onClick={start}
        className="outline-sun grid size-11 shrink-0 place-items-center rounded-full bg-ink text-ink-foreground">
        <Plus size={22} aria-hidden="true" />
      </button>
      {sheets}
    </div>
  );
}
