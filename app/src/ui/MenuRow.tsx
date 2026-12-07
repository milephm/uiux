import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dietFit, isProfileEmpty } from '../domain/diet';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useAddToOrder } from '../screens/visitor/useAddToOrder';
import { useProfile, useSettings } from '../state/stores';
import { DishArt } from './DishArt';
import { FitBadge } from './FitBadge';
import { formatPrice } from './format';
import { Photo } from './Photo';

const noop = () => undefined;

/**
 * A dish on its stall's menu. The row opens the dish; the round + beside it adds one to the order,
 * through the same warnings as "Add to order". A dish that is not for the visitor has no +.
 */
export function MenuRow({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  const { start, sheets } = useAddToOrder(dish, noop);
  const canAdd = isProfileEmpty(profile) || dietFit(dish, profile).fit !== 'not_for_you';
  return (
    <div className="relative border-b border-border sun:border-b-2">
      <Link to={`/dish/${dish.id}`} className="flex gap-3 py-3 text-foreground no-underline">
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="text-base leading-5 font-extrabold" lang="vi">{dish.nameVi}</span>
          <span className="text-[0.8125rem] leading-5 text-muted-foreground">{dish.desc[lang]}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-bold">{formatPrice(dish.price)}</span>
            <FitBadge dish={dish} />
          </span>
        </span>
        <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
          className="outline-sun size-21 shrink-0 rounded-full shadow-[0_6px_14px_rgb(0_0_0/0.14)]" />
      </Link>
      {canAdd && (
        // A 44 px target around a smaller red disc that sits on the corner of the photo.
        <button type="button" aria-label={tr('menu.add', { name: dish.nameVi })} onClick={start}
          className="absolute right-0 bottom-3 grid size-11 translate-x-1.5 translate-y-1.5 place-items-center rounded-full">
          <span className="grid size-9 place-items-center rounded-full bg-ink text-ink-foreground ring-4 ring-background">
            <Plus size={20} aria-hidden="true" />
          </span>
        </button>
      )}
      {sheets}
    </div>
  );
}
