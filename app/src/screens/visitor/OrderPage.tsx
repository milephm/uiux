import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, CalendarX, Plus } from 'lucide-react';
import { isSoldToday } from '../../domain/diet';
import { CUSTOM_NOTE_MAX, ORDER_NOTES, buildOrderCard, orderTotal } from '../../domain/orderCard';
import { toUsd } from '../../domain/stallFacts';
import { useT } from '../../i18n';
import { sendCardView, translateNote } from '../../api/client';
import { useDishes, useStall, useUsdRate } from '../../state/catalog';
import { TIP_CHOICES, TIP_MAX, useOrder, useProfile, useSettings } from '../../state/stores';
import { useOnline } from '../../state/useOnline';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { Chip } from '../../ui/Chip';
import { DishArt } from '../../ui/DishArt';
import { FitBadge } from '../../ui/FitBadge';
import { NotOpenBanner } from '../../ui/NotOpenBanner';
import { formatPrice } from '../../ui/format';
import { Photo } from '../../ui/Photo';
import { RadioPill } from '../../ui/RadioPill';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { SayButton } from '../../ui/SayButton';
import { Sheet } from '../../ui/Sheet';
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

/** The visitor's own note for the cook, with the Vietnamese the vendor will read (FR-11, FR-12). */
function CustomNoteField() {
  const tr = useT();
  const online = useOnline();
  const custom = useOrder((s) => s.custom);
  const setText = useOrder((s) => s.setCustomText);
  const setVi = useOrder((s) => s.setCustomVi);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const text = custom.text.trim();

  const translate = async () => {
    if (text === '' || custom.vi !== undefined || !online || state === 'busy') return;
    setState('busy');
    try {
      setVi(custom.text, await translateNote(text));
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="order-custom" className="text-sm font-semibold">{tr('order.custom.label')}</label>
      <textarea id="order-custom" rows={2} maxLength={CUSTOM_NOTE_MAX} value={custom.text}
        onChange={(e) => { setText(e.target.value); setState('idle'); }} onBlur={() => { void translate(); }}
        aria-describedby="order-custom-state"
        className="outline-sun w-full rounded-[1rem] border-2 border-border bg-band p-3 text-base font-normal text-foreground" />
      <div id="order-custom-state" aria-live="polite" className="flex flex-col gap-1 text-sm empty:hidden">
        {text !== '' && custom.vi !== undefined && (
          <>
            <p><span className="font-semibold text-muted-foreground">{tr('order.custom.onCard')}</span> <strong lang="vi">{custom.vi}</strong></p>
            <p className="text-muted-foreground">{tr('order.custom.machine')}</p>
          </>
        )}
        {text !== '' && custom.vi === undefined && state !== 'busy' && (
          <p className="text-muted-foreground">{tr(state === 'failed' ? 'order.custom.failed' : 'order.custom.untranslated')}</p>
        )}
      </div>
      {text !== '' && custom.vi === undefined && online && (
        <div className="flex flex-col items-start gap-1">
          <Button variant="secondary" size="sm" disabled={state === 'busy'} onClick={() => { void translate(); }}>
            {tr(state === 'busy' ? 'order.custom.translating' : 'order.custom.translate')}
          </Button>
          <p className="text-xs text-muted-foreground">{tr('order.custom.privacy')}</p>
        </div>
      )}
    </div>
  );
}

/** Tip: a few quick amounts, or any amount typed in thousands of đồng. */
function TipField() {
  const tr = useT();
  const tip = useOrder((s) => s.tip);
  const setTip = useOrder((s) => s.setTip);
  const amountId = useId();
  const [other, setOther] = useState(() => !(TIP_CHOICES as readonly number[]).includes(tip));
  const [typed, setTyped] = useState(other ? String(tip) : '');

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="flex w-full items-baseline justify-between gap-3 p-0 text-base font-semibold text-muted-foreground">
        <span>{tr('order.tip')}</span>
        <span className="rounded-full bg-card px-3 py-1 font-extrabold text-foreground">{`${String(tip)}k`}</span>
      </legend>
      <p className="text-sm text-muted-foreground">{tr('order.tip.hint')}</p>
      <div className="flex flex-wrap gap-2">
        {TIP_CHOICES.map((k) => (
          <RadioPill key={k} name="tip" checked={!other && tip === k} onChange={() => { setOther(false); setTip(k); }}>{`${String(k)}k`}</RadioPill>
        ))}
        <RadioPill name="tip" checked={other} onChange={() => { setOther(true); setTip(Number(typed) || 0); }}>{tr('order.tip.other')}</RadioPill>
      </div>
      {other && (
        <div className="flex items-center gap-2">
          <label htmlFor={amountId} className="text-sm font-semibold">{tr('order.tip.amount')}</label>
          <input id={amountId} type="number" inputMode="numeric" min={0} max={TIP_MAX} step={1} value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              const k = Math.trunc(Number(e.target.value));
              setTip(Number.isFinite(k) ? Math.min(TIP_MAX, Math.max(0, k)) : 0);
            }}
            className="outline-sun min-h-11 w-24 rounded-[1rem] border-2 border-border bg-card px-3 text-base font-bold text-foreground" />
          <span className="text-sm font-semibold" aria-hidden="true">k</span>
        </div>
      )}
    </fieldset>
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
  const notes = useOrder((s) => s.notes);
  const toggleNote = useOrder((s) => s.toggleNote);
  const tip = useOrder((s) => s.tip);
  const rate = useUsdRate();
  const now = useNow();
  const [confirmClear, setConfirmClear] = useState(false);
  const dishes = useDishes();
  const stall = useStall(stallId ?? '');
  const profile = useProfile((s) => s.profile);
  const address = useSettings((s) => s.address);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = orderTotal(lines, dishes);
  const withTip = { min: total.min + tip, max: total.max + tip };
  // Counting the view is a courtesy to the association: it never holds up the card, and a failure is ignored.
  const showCard = () => { if (stallId !== null) void sendCardView(stallId).catch(() => undefined); };

  // What the vendor is asked, read aloud: the greeting and the dishes (the server reads at most 100 characters).
  const card = stall && lines.length > 0 ? buildOrderCard(stall, lines, dishes, profile, [], address) : undefined;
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
          <p className="-mt-3 text-base leading-6 text-muted-foreground">
            <Link to={`/stall/${stall.id}`} lang="vi" className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4">{stall.name}</Link>
            {tr('order.subtitle.rest')}
          </p>
        )}
        <div className="-mt-2 flex gap-2">
          {(['order.step.pick', 'order.step.show', 'order.step.pay'] as const).map((k, i) => (
            <span key={k} {...(i === 0 ? { 'aria-current': 'step' as const } : {})}
              className={`flex flex-1 items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-extrabold ${i === 0 ? 'bg-ink text-ink-foreground' : 'bg-band text-muted-foreground'}`}>
              <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] ${i === 0 ? 'bg-pop text-pop-foreground' : 'bg-card text-foreground'}`}>{i + 1}</span>{tr(k)}
            </span>
          ))}
        </div>
        {stall && <NotOpenBanner stall={stall} className="" />}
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

        <section aria-labelledby="order-notes" className="flex flex-col gap-2">
          <h2 id="order-notes" className="text-lg leading-6 font-extrabold tracking-tight">{tr('order.notes')}</h2>
          <div role="group" aria-labelledby="order-notes" className="flex flex-wrap gap-2">
            {ORDER_NOTES.map((n) => (
              <Chip key={n} pressed={notes.includes(n)} onToggle={() => toggleNote(n)}>{tr(`order.note.${n}`)}</Chip>
            ))}
          </div>
          <CustomNoteField />
        </section>

        <section aria-label={tr('order.summary')} className="outline-sun flex flex-col gap-3 rounded-[1.75rem] bg-band p-5">
          <p className="flex items-baseline justify-between gap-3 text-base font-semibold text-muted-foreground">
            <span>{count === 1 ? tr('order.dishes.one') : tr('order.dishes', { n: count })}</span>
            <span>{formatPrice(total)}</span>
          </p>
          <TipField />
          <p className="flex items-baseline justify-between gap-3 border-t border-border pt-3 sun:border-t-2">
            <span className="text-lg font-extrabold">{tr('order.totalCash')}</span>
            <span className="text-right">
              <strong className="text-3xl font-black tracking-tight">{formatPrice(withTip)}</strong>
              <span className="ml-2 text-sm font-semibold text-muted-foreground">{`≈ $${toUsd(withTip.max, rate).toFixed(2)}`}</span>
            </span>
          </p>
        </section>

        <section aria-labelledby="order-noapp" className="rounded-[1.75rem] bg-pop p-5 text-pop-foreground">
          <h2 id="order-noapp" className="text-xs font-extrabold tracking-wide uppercase">{tr('order.noapp.title')}</h2>
          <p className="mt-2 text-lg leading-6 font-bold">{tr(profile.allergies.length > 0 || (profile.otherAllergies ?? []).length > 0 ? 'order.noapp.allergy' : 'order.noapp.body')}</p>
        </section>
      </div>

      {/* Pinned above the bottom bar: the total and the one action of this screen. */}
      <div data-pinned-bottom
        className="sticky bottom-[var(--bottom-space)] z-30 flex flex-col gap-2 rounded-t-[1.75rem] bg-card px-4 pt-3 pb-2 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] sun:border-t-2 sun:border-foreground">
        <ButtonLink to="/order/card" size="lg" className="justify-between pl-6" onClick={showCard}>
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
