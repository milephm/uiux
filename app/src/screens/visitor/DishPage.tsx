import { useState } from 'react';
import { SayButton } from '../../ui/SayButton';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Flag } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { dietFit, factsFromRecipe, isConfirmed, isProfileEmpty, isSoldToday } from '../../domain/diet';
import { toUsd } from '../../domain/stallFacts';
import { SUBSTANCES, inOrder } from '../../domain/substances';
import type { Dish } from '../../domain/types';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useDish, useStall, useUsdRate } from '../../state/catalog';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { ConfirmBadge } from '../../ui/ConfirmBadge';
import { DemoLine } from '../../ui/DemoLine';
import { DishArt } from '../../ui/DishArt';
import { FactGrid } from '../../ui/FactGrid';
import { FitBadge } from '../../ui/FitBadge';
import { formatPrice, formatPriceDate, formatPriceShort } from '../../ui/format';
import { Photo } from '../../ui/Photo';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Stepper } from '../../ui/Stepper';
import NotFound from './NotFound';
import { ReportSheet } from './ReportSheet';
import { useAddToOrder } from './useAddToOrder';

const MAX_QTY = 9;
const HINT = 'text-sm text-muted-foreground';

export default function DishPage() {
  const { dishId } = useParams();
  const dish = useDish(dishId ?? '');
  const stall = useStall(dish?.stallId ?? '');
  if (!dish || !stall?.listed) return <NotFound />;
  return <DishDetail dish={dish} />;
}

/** The known price sources, named in the visitor's language; any other label is shown as written. */
const SOURCE_KEYS = new Map<string, TKey>([
  ['beFood', 'price.source.beFood'],
  ['shop menu', 'price.source.shopMenu'],
  ['press', 'price.source.press'],
]);

/** "45k · confirmed 12 Nov 2026", or the price and where it came from when the dish has a price source. */
function PriceLine({ price }: { price: Dish['price'] }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const rate = useUsdRate();
  const date = formatPriceDate(lang, price.confirmedOn, price.datePrecision);
  const usd = tr('dish.usd', { amount: `$${toUsd(price.max, rate).toFixed(2)}` });
  if (price.source === undefined) {
    return (
      <div>
        <p className="text-2xl font-black tracking-tight">{tr('dish.price', { price: formatPrice(price), date })}</p>
        <p className={HINT}>{usd}</p>
      </div>
    );
  }
  const key = SOURCE_KEYS.get(price.source);
  return (
    <div>
      <p className="text-2xl font-black tracking-tight">{formatPrice(price)}</p>
      <p className={HINT}>{usd} · {tr('price.from', { source: key ? tr(key) : price.source, date })}</p>
    </div>
  );
}

const TINT = {
  none: 'bg-band',
  fits: 'bg-ok-tint',
  ask_first: 'bg-warn-tint',
  not_for_you: 'bg-danger-tint',
} as const;

function DishDetail({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  const now = useNow();
  const [added, setAdded] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [qty, setQty] = useState(1);
  const stall = useStall(dish.stallId);
  const verdict = isProfileEmpty(profile) ? null : dietFit(dish, profile);
  const fit = verdict?.fit ?? 'none';

  const { start: onAdd, sheets, kept } = useAddToOrder(dish, () => { setAdded(true); setQty(1); }, qty);
  const inOrderQty = useOrder((s) => s.lines.find((l) => l.dishId === dish.id)?.qty ?? 0);
  const confirmed = isConfirmed(dish);
  // On a place whose facts come from recipes, an allergic visitor is always offered the question card.
  const hasAllergy = profile.allergies.length > 0 || (profile.otherAllergies ?? []).length > 0;
  const fromRecipe = factsFromRecipe(stall, dish);
  const mayContain = inOrder(dish.mayContain).map((s) => SUBSTANCES[s][lang]).join(', ');
  // The first clause of the description, as written (it may open with a place name): what the dish is, in a few words.
  const what = dish.desc[lang].split(/[,.;]/)[0]?.trim() ?? '';
  const avoidedHere = verdict ? verdict.substances.map((s) => SUBSTANCES[s][lang]).join(', ') : '';

  return (
    <main className="flex min-h-dvh flex-col">
      <div className="relative h-[19rem] overflow-hidden" data-testid="dish-photo">
        <span aria-hidden="true" className="pop-swoosh absolute -top-32 left-1/2 h-[25rem] w-[150%] -translate-x-1/2 rounded-[50%]" />
        <Photo photo={dish.photo} alt={dish.nameVi} size="large" credit fallback={<DishArt dish={dish} />}
          className="plate absolute top-16 left-1/2 size-56 -translate-x-1/2 border-8" creditClassName="right-1/2 bottom-3 translate-x-1/2" />
        <ScreenHeader back overPhoto>
          <SayButton text={dish.nameVi} name={dish.nameVi} label={tr('dish.hear')} className="bg-ink! text-ink-foreground! hover:bg-ink/90!" />
        </ScreenHeader>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-4 pt-1 pb-6">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[2.125rem] leading-none font-black tracking-tight" lang="vi">{dish.nameVi}</h1>
          <p className="mt-1.5 line-clamp-2 text-base leading-6 text-muted-foreground">
            <span className="font-semibold text-foreground">{`“${dish.sayIt}”`}</span>
            {' · '}{what}
          </p>
        </div>

        <section data-fit={fit} aria-label={tr('dish.fitPanel')}
          className={`outline-sun flex flex-col items-start gap-2 rounded-[1.5rem] p-4 ${TINT[fit]}`}>
          <FitBadge dish={dish} showReason />
          {fit === 'none' && (
            <p className="text-sm">
              {tr('dish.noProfile')}{' '}
              <Link to="/welcome/profile" className="font-bold text-foreground underline underline-offset-4">{tr('diet.setProfile')}</Link>
            </p>
          )}
          {(confirmed || verdict?.reason !== 'unconfirmed') && <ConfirmBadge dish={dish} fromRecipe={fromRecipe} />}
          {dish.availability === 'on_request' && <p className="text-sm">{tr('dish.onRequest')}</p>}
          {(fit === 'ask_first' || (fit === 'fits' && ((verdict?.others?.length ?? 0) > 0 || (fromRecipe && hasAllergy)))) && <ButtonLink to={`/diet-card/${dish.id}`} variant="secondary" size="sm">{tr('dish.askVendor')}</ButtonLink>}
          {fit === 'not_for_you' && <ButtonLink to="/welcome/profile" variant="secondary" size="sm">{tr('dish.changeProfile')}</ButtonLink>}
        </section>

        <FactGrid dish={dish} />
        <p>{dish.desc[lang]}</p>
        {stall && (
          <p className={HINT}>
            <Link to={`/stall/${stall.id}`} lang="vi" className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4">{stall.name}</Link>
          </p>
        )}
        <PriceLine price={dish.price} />
        {dish.mayContain.length > 0 && (
          <p className="text-sm">{tr('dish.mayContain', { list: mayContain })}{confirmed ? '' : ` ${tr('dish.notConfirmed')}`}</p>
        )}
        {dish.availability === 'lunar_1_15' && (
          <p className="text-sm font-semibold">{tr(isSoldToday(dish, now) ? 'dish.lunar.yes' : 'dish.lunar.no')}</p>
        )}

        <Accordion type="multiple" className="border-t border-border sun:border-t-2">
          <AccordionItem value="ingredients" className="border-b border-border sun:border-b-2">
            <AccordionTrigger className="min-h-12 items-center py-3 text-base font-bold hover:no-underline">
              {tr('dish.ingredients')} · {dish.ingredients.length}
            </AccordionTrigger>
            <AccordionContent>
              <ul className="flex flex-col gap-1.5 pb-2 text-sm">
                {dish.ingredients.map((i) => (
                  <li key={i.vi} className="flex flex-wrap justify-between gap-x-3">
                    <strong lang="vi">{i.vi}</strong>
                    {lang === 'en' && <span className="text-muted-foreground">{i.en}</span>}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
          {dish.howToEat.length > 0 && (
            <AccordionItem value="how" className="border-b border-border sun:border-b-2">
              <AccordionTrigger className="min-h-12 items-center py-3 text-base font-bold hover:no-underline">
                {tr('dish.howToEat')}
              </AccordionTrigger>
              <AccordionContent>
                <ol className="flex list-decimal flex-col gap-1.5 pb-2 pl-5 text-sm">
                  {dish.howToEat.map((step) => <li key={step.en}>{step[lang]}</li>)}
                </ol>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>

        {fromRecipe && <DemoLine />}
        <Button variant="link" onClick={() => setReporting(true)}>
          <Flag size={18} aria-hidden="true" />{tr('stall.report')}
        </Button>
      </div>

      {/* Pinned at the bottom of the screen: the page has no bottom bar. */}
      <div data-pinned-bottom
        className="sticky bottom-0 z-30 flex flex-col gap-2 rounded-t-[1.75rem] bg-card px-4 pt-3 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] pb-[calc(0.5rem+var(--safe-bottom))] sun:border-t-2 sun:border-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm empty:hidden">
          <p role="status" className="font-semibold text-ok empty:hidden">{added ? tr('dish.added') : kept ? tr('dish.kept') : ''}</p>
          {inOrderQty > 0 && <p>{tr('dish.inOrder', { n: inOrderQty })}</p>}
          {inOrderQty > 0 && <Link to="/order" className="ml-auto inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">{tr('dish.viewOrder')}</Link>}
        </div>
        {fit === 'not_for_you' ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">{tr('diet.notForYou', { list: avoidedHere })}</p>
            <ButtonLink to="/explore">{tr('card.findAnother')}</ButtonLink>
            {/* Still the visitor's choice: adding it goes through the "Add this dish anyway?" warning. */}
            <Button variant="link" className="self-center" onClick={onAdd}>{tr('dish.add')}</Button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Stepper value={qty} min={1} max={MAX_QTY} onChange={setQty} label={tr('dish.quantity')} />
            <Button size="lg" className="min-w-0 flex-1 justify-between gap-2 pl-4" onClick={onAdd}>
              {/* May wrap onto two lines on a narrow phone or at a large text size, rather than push the arrow off screen. */}
              <span className="min-w-0 text-left leading-5 [text-wrap:balance]">{tr('dish.add')} · {formatPriceShort({ min: dish.price.min * qty, max: dish.price.max * qty })}</span>
              <span className="-mr-4 ml-auto grid size-10 shrink-0 place-items-center rounded-full bg-pop text-pop-foreground" aria-hidden="true"><ArrowRight size={20} strokeWidth={2.8} /></span>
            </Button>
          </div>
        )}
      </div>

      {sheets}
      <ReportSheet open={reporting} onClose={() => setReporting(false)} stallId={dish.stallId} dishId={dish.id} />
    </main>
  );
}
