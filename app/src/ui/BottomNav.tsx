import { Link } from 'react-router-dom';
import type { ComponentType } from 'react';
import { useT, type TKey } from '../i18n';
import { useOrder } from '../state/stores';
import { CompassIcon, HeartIcon, HomeIcon, MapIcon, ReceiptIcon } from './NavIcons';

const tabs: { to: string; key: TKey; Icon: ComponentType<{ size?: number }> }[] = [
  { to: '/', key: 'nav.home', Icon: HomeIcon },
  { to: '/explore', key: 'nav.explore', Icon: CompassIcon },
  { to: '/order', key: 'nav.order', Icon: ReceiptIcon },
  { to: '/tour', key: 'nav.tour', Icon: MapIcon },
  { to: '/saved', key: 'nav.saved', Icon: HeartIcon },
];

/** Height of the bar without the phone's safe area, for whatever has to sit above it. */
export const BAR_HEIGHT = '4.375rem';

const TAB = 'relative flex min-h-11 min-w-0 max-w-[4.25rem] flex-1 flex-col items-center justify-center gap-0.5 text-nav-foreground no-underline group';
/* A label never wraps; it stops growing with the text-size setting once five of them would not fit. A tab is a
   little wider than "Trang chủ" (65 px at 13 px), and the bar keeps a narrow edge so five still fit at 360 px. */
const LABEL = 'text-[max(11px,min(13px,3.5vw))] leading-4 font-semibold whitespace-nowrap';

/** `active` is the path of the tab to mark as current, or null when none belongs to the page. */
export default function BottomNav({ active }: { active: string | null }) {
  const tr = useT();
  const count = useOrder((s) => s.count());
  return (
    <nav aria-label={tr('nav.label')} data-pinned-bottom
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex h-[calc(4.375rem+var(--safe-bottom))] max-w-[30rem] items-start justify-between rounded-t-[1.75rem] bg-nav px-3 pt-2.5 pb-[var(--safe-bottom)] text-nav-foreground sun:border-t-2 sun:border-foreground">
      {tabs.map(({ to, key, Icon }) => {
        const badge = to === '/order' && count > 0;
        return (
          <Link key={to} to={to} className={TAB}
            {...(active === to ? { 'aria-current': 'page' as const } : {})}
            {...(badge ? { 'aria-label': count === 1 ? tr('nav.orderCount.one') : tr('nav.orderCount', { n: count }) } : {})}>
            <span className="relative grid h-8 w-[3.25rem] place-items-center rounded-full group-aria-[current=page]:bg-cream group-aria-[current=page]:text-nav-active-foreground">
              <Icon size={22} aria-hidden="true" />
              {badge && (
                <span aria-hidden="true"
                  className="absolute -top-1 right-0 min-w-5 rounded-full bg-cream px-1 text-center text-[0.6875rem] leading-5 font-bold text-nav-active-foreground">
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
