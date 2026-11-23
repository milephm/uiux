import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarX } from 'lucide-react';
import { isSoldToday } from '../../domain/diet';
import { useNow } from '../../state/useNow';
import { FitBadge } from '../../ui/FitBadge';
import { DISHES, dishById } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import { orderTotal } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useOrder, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { formatPrice } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { StatusLine } from '../../ui/StatusLine';
import { ButtonLink } from '../../ui/ButtonLink';
import './visitor.css';

export function EmptyOrder() {
  const tr = useT();
  return (
    <>
      <p>{tr('order.empty')}</p>
      <ButtonLink to="/explore">{tr('order.browse')}</ButtonLink>
    </>
  );
}

export default function OrderPage() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const stallId = useOrder((s) => s.stallId);
  const lines = useOrder((s) => s.lines);
  const setQty = useOrder((s) => s.setQty);
  const toggleOption = useOrder((s) => s.toggleOption);
  const clear = useOrder((s) => s.clear);
  const now = useNow();
  const [confirmClear, setConfirmClear] = useState(false);
  const stall = stallId ? stallById(stallId) : undefined;

  if (lines.length === 0) {
    return (
      <main className="screen vis">
        <ScreenHeader title={tr('order.title')} />
        <EmptyOrder />
      </main>
    );
  }

  return (
    <main className="screen vis">
      <ScreenHeader title={tr('order.title')} />
      {stall && (
        <p>
          <Link to={`/stall/${stall.id}`} lang="vi" className="vis-row__label">{stall.name}</Link>{' '}
          <StatusLine stall={stall} />
        </p>
      )}
      <ul className="vis-plain vis-order-lines">
        {lines.map((line) => {
          const dish = dishById(line.dishId);
          if (!dish) return null;
          return (
            <li key={line.dishId} className="vis-order-line">
              <div className="vis-row">
                <strong lang="vi">{dish.nameVi}</strong>
                <Stepper value={line.qty} min={0} max={9} label={dish.nameVi}
                  onChange={(qty) => setQty(dish.id, qty)} />
              </div>
              <div className="vis-order-flags">
                <FitBadge dish={dish} />
                {!isSoldToday(dish, now) && (
                  <span className="vis-status"><CalendarX size={16} aria-hidden="true" />{tr('order.notSoldToday')}</span>
                )}
              </div>
              {dish.options.length > 0 && (
                <div className="vis-options">
                  {dish.options.map((o) => (
                    <Chip key={o.id} pressed={line.optionIds.includes(o.id)}
                      onToggle={() => toggleOption(dish.id, o.id)}>{o[lang]}</Chip>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="vis-order-total">{tr('order.total')}: <span>{formatPrice(orderTotal(lines, DISHES))}</span></p>
      <p className="vis-hint">{tr('order.cash')}</p>
      <ButtonLink to="/order/card">{tr('order.show')}</ButtonLink>
      <Button variant="secondary" onClick={() => setConfirmClear(true)}>{tr('order.clear')}</Button>

      <Sheet open={confirmClear} onClose={() => setConfirmClear(false)} title={tr('order.clear.title')}>
        <p>{tr('order.clear.body')}</p>
        <div className="vis-actions">
          <Button onClick={() => { clear(); setConfirmClear(false); }}>{tr('order.clear.confirm')}</Button>
          <Button variant="secondary" onClick={() => setConfirmClear(false)}>{tr('order.clear.keep')}</Button>
        </div>
      </Sheet>
    </main>
  );
}
