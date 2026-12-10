import { Link } from 'react-router-dom';
import { orderTotal } from '../domain/orderCard';
import { useT } from '../i18n';
import { useDishes } from '../state/catalog';
import { useOrder } from '../state/stores';
import { formatPrice } from './format';
import { ReceiptIcon } from './NavIcons';

/** Height of the order bar with the gap under it, for the space screens keep clear at their end. */
export const ORDER_BAR_SPACE = '4.75rem';

/** "View order · 2 dishes  75k": a dark pill that floats above the tab bar while the order has something in it. */
export function OrderBar() {
  const tr = useT();
  const lines = useOrder((s) => s.lines);
  const count = useOrder((s) => s.count());
  const dishes = useDishes();
  if (count === 0) return null;
  const total = formatPrice(orderTotal(lines, dishes));
  return (
    <Link to="/order" data-pinned-bottom
      aria-label={count === 1 ? tr('order.bar.label.one', { total }) : tr('order.bar.label', { n: count, total })}
      className="outline-sun fixed inset-x-0 bottom-[calc(4.375rem+var(--safe-bottom)+0.5rem)] z-40 mx-auto flex min-h-[3.75rem] w-[calc(100%-2rem)] max-w-[27.5rem] items-center gap-3 rounded-full bg-night py-2 pr-5 pl-2 text-night-foreground no-underline shadow-float dark:border dark:border-white/15">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-chili text-chili-foreground"><ReceiptIcon size={20} /></span>
      <span className="min-w-0 flex-1 text-base leading-[1.375rem] font-bold">
        {count === 1 ? tr('order.bar.dishes.one') : tr('order.bar.dishes', { n: count })}
      </span>
      <span className="text-[1.375rem] leading-[1.625rem] font-extrabold whitespace-nowrap text-amber">{total}</span>
    </Link>
  );
}
