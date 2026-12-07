import { Link } from 'react-router-dom';
import { Compass, Home, Map, ShoppingBag, Star } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useT, type TKey } from '../i18n';
import { useOrder } from '../state/stores';

const tabs: { to: string; key: TKey; Icon: LucideIcon }[] = [
  { to: '/', key: 'nav.home', Icon: Home },
  { to: '/explore', key: 'nav.explore', Icon: Compass },
  { to: '/order', key: 'nav.order', Icon: ShoppingBag },
  { to: '/tour', key: 'nav.tour', Icon: Map },
  { to: '/saved', key: 'nav.saved', Icon: Star },
];

/** Height of the bar without the phone's safe area, for whatever has to sit above it. */
export const BAR_HEIGHT = '4rem';

const TAB = 'relative flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 text-muted-foreground no-underline aria-[current=page]:font-extrabold aria-[current=page]:text-primary-press dark:aria-[current=page]:text-primary group';
/* A label never wraps; it stops growing with the text-size setting once five of them would not fit. */
const LABEL = 'text-[max(11px,min(0.75rem,3.5vw))] leading-4 whitespace-nowrap';

/** `active` is the path of the tab to mark as current, or null when none belongs to the page. */
export default function BottomNav({ active }: { active: string | null }) {
  const tr = useT();
  const count = useOrder((s) => s.count());
  return (
    <nav aria-label={tr('nav.label')} data-pinned-bottom
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex h-[calc(4rem+var(--safe-bottom))] max-w-[30rem] border-t border-border bg-card pb-[var(--safe-bottom)] sun:border-t-2 sun:border-foreground">
      {tabs.map(({ to, key, Icon }) => {
        const badge = to === '/order' && count > 0;
        return (
          <Link key={to} to={to} className={TAB}
            {...(active === to ? { 'aria-current': 'page' as const } : {})}
            {...(badge ? { 'aria-label': count === 1 ? tr('nav.orderCount.one') : tr('nav.orderCount', { n: count }) } : {})}>
            <span className="relative grid h-7 w-12 place-items-center rounded-full group-aria-[current=page]:bg-pop-tint">
              <Icon size={22} aria-hidden="true" />
              {badge && (
                <span aria-hidden="true"
                  className="absolute -top-1.5 left-7 min-w-5 rounded-full bg-primary px-1 text-center text-[0.6875rem] leading-5 font-bold text-primary-foreground">
                  {count}
                </span>
              )}
            </span>
            <span className={LABEL}>{tr(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
