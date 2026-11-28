import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarX } from 'lucide-react';
import { isSoldToday } from '../../domain/diet';
import { buildOrderCard, orderTotal } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useDishes, useStall } from '../../state/catalog';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { Chip } from '../../ui/Chip';
import { DishArt } from '../../ui/DishArt';
import { FitBadge } from '../../ui/FitBadge';
import { formatPrice } from '../../ui/format';
import { Photo } from '../../ui/Photo';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { SayButton } from '../../ui/SayButton';
import { Sheet } from '../../ui/Sheet';
import { StatusLine } from '../../ui/StatusLine';
import { Stepper } from '../../ui/Stepper';

export function EmptyOrder() {
  const tr = useT();
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-lg font-bold">{tr('order.empty')}</p>
      <ButtonLink to="/explore">{tr('order.browse')}</ButtonLink>
    </div>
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
  const dishes = useDishes();
  const stall = useStall(stallId ?? '');
  const profile = useProfile((s) => s.profile);

  // What the vendor is asked, read aloud: the greeting and the dishes (the server reads at most 100 characters).
  const card = stall && lines.length > 0 ? buildOrderCard(stall, lines, dishes, profile) : undefined;
  const sentence = card ? `${card.greeting.replace(/:$/, '')} ${card.items.map((i) => i.text.replace(' × ', ' ')).join(', ')}` : '';
  const spoken = sentence.length > 0 && sentence.length <= 100 ? sentence : undefined;

  if (lines.length === 0) {
    return (
      <main className="flex flex-col gap-4 px-4 pt-2 pb-bottom">
        <ScreenHeader title={tr('order.title')} />
        <EmptyOrder />
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col pb-[var(--bottom-space)]">
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-4">
        <ScreenHeader title={tr('order.title')} />
        {stall && (
          <p className="flex flex-col items-start gap-0.5">
            <Link to={`/stall/${stall.id}`} lang="vi" className="inline-flex min-h-11 items-center font-bold text-foreground underline underline-offset-4">{stall.name}</Link>
            <StatusLine stall={stall} />
          </p>
        )}
        <ul className="m-0 flex list-none flex-col p-0">
          {lines.map((line) => {
            const dish = dishes.find((d) => d.id === line.dishId);
            if (!dish) return null;
            return (
              <li key={line.dishId} className="flex gap-3 border-b border-border py-3 sun:border-b-2">
                <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
                  className="outline-sun size-14 shrink-0 rounded-xl" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <strong lang="vi">{dish.nameVi}</strong>
                    <Stepper value={line.qty} min={0} max={9} label={dish.nameVi}
                      onChange={(qty) => setQty(dish.id, qty)} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 empty:hidden">
                    <FitBadge dish={dish} />
                    {!isSoldToday(dish, now) && (
                      <span className="outline-sun inline-flex min-h-8 items-center gap-1 rounded-full bg-band px-3 text-sm font-bold">
                        <CalendarX size={16} aria-hidden="true" />{tr('order.notSoldToday')}
                      </span>
                    )}
                  </div>
                  {dish.options.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {dish.options.map((o) => (
                        <Chip key={o.id} pressed={line.optionIds.includes(o.id)}
                          onToggle={() => toggleOption(dish.id, o.id)}>{o[lang]}</Chip>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {spoken && <SayButton text={spoken} name={tr('say.orderName')} label={tr('say.order')} className="self-start" />}
        <p className="text-sm text-muted-foreground">{tr('order.cash')}</p>
        <Button variant="link" className="self-start" onClick={() => setConfirmClear(true)}>{tr('order.clear')}</Button>
      </div>

      {/* Pinned above the bottom bar: the total and the one action of this screen. */}
      <div data-pinned-bottom
        className="sticky bottom-[var(--bottom-space)] z-30 flex flex-col gap-2 border-t border-border bg-card px-3 py-2 sun:border-t-2 sun:border-foreground">
        <p className="flex items-baseline justify-between gap-3 text-lg font-extrabold">
          <span>{tr('order.total')}:</span> <span>{formatPrice(orderTotal(lines, dishes))}</span>
        </p>
        <ButtonLink to="/order/card">{tr('order.show')}</ButtonLink>
      </div>

      <Sheet open={confirmClear} onClose={() => setConfirmClear(false)} title={tr('order.clear.title')}>
        <p>{tr('order.clear.body')}</p>
        <div className="flex flex-col gap-2">
          <Button onClick={() => { clear(); setConfirmClear(false); }}>{tr('order.clear.confirm')}</Button>
          <Button variant="secondary" onClick={() => setConfirmClear(false)}>{tr('order.clear.keep')}</Button>
        </div>
      </Sheet>
    </main>
  );
}
