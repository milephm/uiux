import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Flame, Flag } from 'lucide-react';
import { dishById } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import { dietFit, isConfirmed, isProfileEmpty, isSoldToday } from '../../domain/diet';
import { SUBSTANCES, inOrder } from '../../domain/substances';
import type { Dish, Substance } from '../../domain/types';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { ConfirmBadge } from '../../ui/ConfirmBadge';
import { Button } from '../../ui/Button';
import { DishArt } from '../../ui/DishArt';
import { FitBadge } from '../../ui/FitBadge';
import { formatDate, formatPrice } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import NotFound from './NotFound';
import { useAddToOrder } from './useAddToOrder';
import { ReportSheet } from './ReportSheet';
import { ButtonLink } from '../../ui/ButtonLink';
import './visitor.css';

export default function DishPage() {
  const { dishId } = useParams();
  const dish = dishById(dishId ?? '');
  if (!dish || !stallById(dish.stallId)?.listed) return <NotFound />;
  return <DishDetail dish={dish} />;
}

function brothKey(dish: Dish): TKey {
  if (!isConfirmed(dish)) return 'dish.broth.unknown';
  return dish.contains.includes('bone_broth') ? 'dish.broth.yes' : 'dish.broth.no';
}

function fishSauceKey(dish: Dish): TKey {
  if (!isConfirmed(dish)) return 'dish.fishSauce.unknown';
  if (!dish.contains.includes('fish_sauce')) return 'dish.fishSauce.no';
  return dish.removable.includes('fish_sauce') ? 'dish.fishSauce.removable' : 'dish.fishSauce.yes';
}

/** FR-07: what the dish contains, whatever the visitor's profile. */
function Allergens({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const confirmed = isConfirmed(dish);
  const names = (items: Substance[]) => inOrder(items).map((s) => SUBSTANCES[s][lang]).join(', ');
  const suffix = confirmed ? '' : ` ${tr('dish.notConfirmed')}`;
  if (!confirmed && dish.contains.length === 0 && dish.mayContain.length === 0) {
    return <p>{tr('dish.contains.unknown')}</p>;
  }
  return (
    <>
      {dish.contains.length > 0 && <p>{tr('dish.contains', { list: names(dish.contains) })}{suffix}</p>}
      {dish.mayContain.length > 0 && <p>{tr('dish.mayContain', { list: names(dish.mayContain) })}{suffix}</p>}
    </>
  );
}

function DishDetail({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  const now = useNow();
  const [added, setAdded] = useState(false);
  const [reporting, setReporting] = useState(false);
  const stall = stallById(dish.stallId);
  const fit = isProfileEmpty(profile) ? 'none' : dietFit(dish, profile).fit;
  const askFirst = fit === 'ask_first';

  const { start: onAdd, sheets, kept } = useAddToOrder(dish, () => setAdded(true));
  const qty = useOrder((s) => s.lines.find((l) => l.dishId === dish.id)?.qty ?? 0);

  return (
    <main className="screen vis vis-dish">
      <ScreenHeader title={dish.nameVi} titleLang="vi" back />
      <DishArt dish={dish} />
      <p>{dish.desc[lang]}</p>
      <p className="vis-say">{tr('dish.say', { sayIt: dish.sayIt })}</p>
      <p className="vis-price">{tr('dish.price', { price: formatPrice(dish.price), date: formatDate(lang, dish.price.confirmedOn) })}</p>
      <p className="vis-spice">
        {Array.from({ length: dish.spice }, (_, i) => <Flame key={i} size={20} aria-hidden="true" />)}
        {tr(`dish.spice.${dish.spice}` as TKey)}
      </p>
      {stall && <Link to={`/stall/${stall.id}`} lang="vi" className="vis-link">{stall.name}</Link>}

      <section className={`vis-fit vis-fit--${fit}`}>
        <FitBadge dish={dish} showReason />
        <ConfirmBadge dish={dish} />
        {dish.availability === 'lunar_1_15' && (
          <p>{tr(isSoldToday(dish, now) ? 'dish.lunar.yes' : 'dish.lunar.no')}</p>
        )}
        {dish.availability === 'on_request' && <p>{tr('dish.onRequest')}</p>}
        {askFirst && <ButtonLink to={`/diet-card/${dish.id}`} variant="secondary">{tr('dish.askVendor')}</ButtonLink>}
        {fit === 'not_for_you' && <ButtonLink to="/welcome" variant="secondary">{tr('dish.changeProfile')}</ButtonLink>}
      </section>

      <section aria-labelledby="dish-ingredients">
        <h2 id="dish-ingredients" className="vis-section-title">{tr('dish.ingredients')}</h2>
        <ul className="vis-ingredients vis-plain">
          {dish.ingredients.map((i) => (
            <li key={i.vi}><strong lang="vi">{i.vi}</strong>{lang === 'en' && <span className="vis-soft">{i.en}</span>}</li>
          ))}
        </ul>
        <p>{tr(brothKey(dish))}</p>
        <p>{tr(fishSauceKey(dish))}</p>
        <Allergens dish={dish} />
      </section>

      <section aria-labelledby="dish-how">
        <h2 id="dish-how" className="vis-section-title">{tr('dish.howToEat')}</h2>
        <ol className="vis-steps">
          {dish.howToEat.map((step) => <li key={step.en}>{step[lang]}</li>)}
        </ol>
      </section>

      <Button variant="secondary" onClick={() => setReporting(true)}>
        <Flag size={20} aria-hidden="true" />{tr('stall.report')}
      </Button>

      <div className="vis-pinned">
        <p role="status" className="vis-added">{added ? tr('dish.added') : kept ? tr('dish.kept') : ''}</p>
        {qty > 0 && <p className="vis-in-order">{tr('dish.inOrder', { n: qty })}</p>}
        {qty > 0 ? (
          <div className="vis-pinned__row">
            <ButtonLink to="/order">{tr('dish.viewOrder')}</ButtonLink>
            <Button variant="secondary" onClick={onAdd}>{tr('dish.addMore')}</Button>
          </div>
        ) : (
          <Button onClick={onAdd}>{tr('dish.add')}</Button>
        )}
      </div>

      {sheets}
      <ReportSheet open={reporting} onClose={() => setReporting(false)} stallId={dish.stallId} dishId={dish.id} />
    </main>
  );
}
