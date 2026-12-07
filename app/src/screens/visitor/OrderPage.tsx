import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, CalendarX, ChevronRight, Plus } from 'lucide-react';
import { platePhoto } from '../../domain/catalog';
import { isSoldToday } from '../../domain/diet';
import { buildOrderCard, orderTotal } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useDishes, useDishesOfStall, useStall } from '../../state/catalog';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { Chip } from '../../ui/Chip';
import { DishArt } from '../../ui/DishArt';
import { FitBadge } from '../../ui/FitBadge';
import { NotOpenBanner } from '../../ui/NotOpenBanner';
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
    <div className="flex flex-col items-center gap-3 rounded-3xl bg-band px-6 py-10 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-card text-primary shadow-float" aria-hidden="true"><Banknote size={28} /></span>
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
  const stallDishes = useDishesOfStall(stallId ?? '');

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
        <div className="-mt-2 flex gap-2">
          {(['order.step.pick', 'order.step.show', 'order.step.pay'] as const).map((k, i) => (
            <span key={k} {...(i === 0 ? { 'aria-current': 'step' as const } : {})}
              className={`flex flex-1 items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-extrabold ${i === 0 ? 'bg-ink text-ink-foreground' : 'bg-band text-muted-foreground'}`}>
              <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] ${i === 0 ? 'bg-pop text-pop-foreground' : 'bg-card text-foreground'}`}>{i + 1}</span>{tr(k)}
            </span>
          ))}
        </div>
        {stall && (
          <section className="flex flex-col gap-3">
            <Link to={`/stall/${stall.id}`}
              className="outline-sun pop-swoosh flex items-center gap-3 rounded-[1.75rem] p-3.5 no-underline">
              <Photo photo={platePhoto(stall, stallDishes)} alt="" size="thumb" fallback={<DishArt art={stall.art} />}
                className="plate size-16 shrink-0 border-4" />
              <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                <span className="text-xs font-extrabold text-[#6B4200] uppercase sun:text-foreground">{tr('order.stallLabel')}</span>
                <span lang="vi" className="text-lg leading-6 font-black">{stall.name}</span>
                <StatusLine stall={stall} />
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-foreground" aria-hidden="true"><ChevronRight size={20} /></span>
            </Link>
            <NotOpenBanner stall={stall} className="" />
          </section>
        )}
        <ul className="m-0 flex list-none flex-col p-0">
          {lines.map((line) => {
            const dish = dishes.find((d) => d.id === line.dishId);
            if (!dish) return null;
            return (
              <li key={line.dishId} className="flex gap-3.5 border-b border-border py-3.5 sun:border-b-2">
                <Photo photo={dish.photo} alt={dish.nameVi} size="thumb" fallback={<DishArt dish={dish} />}
                  className="outline-sun size-18 shrink-0 rounded-full shadow-[0_6px_14px_rgb(0_0_0/0.14)]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <span className="flex flex-col">
                      <strong lang="vi" className="text-base font-extrabold">{dish.nameVi}</strong>
                      <span className="text-sm font-semibold text-muted-foreground">{formatPrice(dish.price)}</span>
                    </span>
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
        {stall && (
          <Link to={`/stall/${stall.id}#stall-menu`}
            className="outline-sun inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-dashed border-input font-extrabold text-foreground no-underline hover:bg-band">
            <Plus size={18} aria-hidden="true" />{tr('order.addMore')}
          </Link>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {spoken && <SayButton text={spoken} name={tr('say.orderName')} label={tr('say.order')} />}
          <Button variant="link" onClick={() => setConfirmClear(true)}>{tr('order.clear')}</Button>
        </div>

        {/* What happens next, so the empty space under a short order is used for the step a first-timer worries about. */}
        <section aria-labelledby="order-how" className="outline-sun rounded-[1.75rem] bg-band p-5">
          <h2 id="order-how" className="mb-3 text-lg leading-6 font-black">{tr('order.how')}</h2>
          <div className="flex flex-col gap-3">
            {(['order.how.1', 'order.how.2', 'order.how.3'] as const).map((k, i) => (
              <p key={k} className="flex items-start gap-3 text-sm leading-5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-pop text-sm font-extrabold text-pop-foreground" aria-hidden="true">{i + 1}</span>
                <span className="pt-1">{tr(k)}</span>
              </p>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm font-semibold">
            <Banknote size={18} aria-hidden="true" />{tr('order.cash')}
          </p>
        </section>
      </div>

      {/* Pinned above the bottom bar: the total and the one action of this screen. */}
      <div data-pinned-bottom
        className="sticky bottom-[var(--bottom-space)] z-30 flex flex-col gap-2 rounded-t-[1.75rem] bg-card px-4 pt-3 pb-2 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] sun:border-t-2 sun:border-foreground">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-muted-foreground">{tr('order.total')}:</span>
          <span className="text-2xl font-black tracking-tight">{formatPrice(orderTotal(lines, dishes))}</span>
        </p>
        <ButtonLink to="/order/card" size="lg" className="justify-between pl-6">
          {tr('order.show')}
          <span className="-mr-3 ml-auto grid size-10 place-items-center rounded-full bg-pop text-pop-foreground" aria-hidden="true"><ArrowRight size={20} strokeWidth={2.8} /></span>
        </ButtonLink>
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
