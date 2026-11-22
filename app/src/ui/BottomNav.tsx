import { NavLink } from 'react-router-dom';
import { Compass, Home, Map, ShoppingBag, Star } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useT, type TKey } from '../i18n';
import { useOrder } from '../state/stores';
import './BottomNav.css';

const tabs: { to: string; key: TKey; Icon: LucideIcon }[] = [
  { to: '/', key: 'nav.home', Icon: Home },
  { to: '/explore', key: 'nav.explore', Icon: Compass },
  { to: '/order', key: 'nav.order', Icon: ShoppingBag },
  { to: '/tour', key: 'nav.tour', Icon: Map },
  { to: '/saved', key: 'nav.saved', Icon: Star },
];

export default function BottomNav() {
  const tr = useT();
  const count = useOrder((s) => s.count());
  return (
    <nav className="bottom-nav" aria-label={tr('nav.label')}>
      {tabs.map(({ to, key, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={`bottom-nav__tab${to === '/order' ? ' bottom-nav__tab--order' : ''}`}
          {...(to === '/order' && count > 0 ? { 'aria-label': count === 1 ? tr('nav.orderCount.one') : tr('nav.orderCount', { n: count }) } : {})}
        >
          <Icon size={22} aria-hidden="true" />
          <span>{tr(key)}</span>
          {to === '/order' && count > 0 && <span className="bottom-nav__badge" aria-hidden="true">{count}</span>}
        </NavLink>
      ))}
    </nav>
  );
}
