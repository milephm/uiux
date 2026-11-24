import { Link } from 'react-router-dom';
import { orderTotal } from '../domain/orderCard';
import { useT } from '../i18n';
import { useDishes } from '../state/catalog';
import { useOrder } from '../state/stores';
import { formatPrice } from './format';

/** Height of the order bar with the gap under it, for the space screens keep clear at their end. */
export const ORDER_BAR_SPACE = '4rem';

/** "View order · 2 · 70–80k": floats above the bottom bar while the order has something in it. */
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
      className="fixed inset-x-0 bottom-[calc(3.5rem+var(--safe-bottom)+0.5rem)] z-40 mx-auto flex min-h-12 w-[calc(100%-1.5rem)] max-w-[28.5rem] items-center justify-between gap-3 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground no-underline shadow-float">
      <span className="flex items-center gap-2">
        <span className="min-w-6 rounded-md bg-primary-foreground px-1.5 text-center text-sm leading-6 text-primary">{count}</span>
        {tr('order.bar')}
      </span>
      <span>{total}</span>
    </Link>
  );
}
