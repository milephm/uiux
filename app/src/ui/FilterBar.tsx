import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DISTANCES, FOOD_KINDS, PRICE_CAPS } from '../domain/catalog';
import type { ActiveFilter, Distance } from '../domain/catalog';
import { isProfileEmpty } from '../domain/diet';
import type { StallArt } from '../domain/types';
import { useT } from '../i18n';
import type { TKey } from '../i18n';
import { useProfile } from '../state/stores';
import { useActiveFilters, useFilteredStalls, useFilters, useListedStalls } from '../state/useFilters';
import type { LocationNeed } from '../state/useFilters';
import { Button } from './Button';
import { Chip } from './Chip';
import { CheckPill, RadioPill } from './RadioPill';
import { Sheet } from './Sheet';

type Tr = ReturnType<typeof useT>;

const kindLabel = (tr: Tr, art: StallArt) => tr(`filter.kind.${art}` as TKey);
const distanceLabel = (tr: Tr, m: Distance) => tr(`filter.within.${String(m)}` as TKey);

/** The words of a filter that is on, as its chip in the bar shows them. */
function labelOf(tr: Tr, f: ActiveFilter): string {
  switch (f.key) {
    case 'openNow': return tr('filter.open');
    case 'fitsMe': return tr('filter.fits');
    case 'price': return tr('filter.under', { n: f.cap });
    case 'kind': return kindLabel(tr, f.art);
    case 'distance': return distanceLabel(tr, f.m);
  }
}

const HINT = 'text-sm leading-5 text-muted-foreground';

/** What the last location request is doing for `need`: looking, or failed. Nothing otherwise. */
function LocationNote({ need }: { need: LocationNeed }) {
  const tr = useT();
  const locating = useFilters((s) => s.locating);
  const off = useFilters((s) => s.locationOff);
  if (locating === need) return <p className={HINT} role="status">{tr('explore.locating')}</p>;
  if (off === need) return <p className={HINT} role="status">{tr(need === 'distance' ? 'filter.distance.off' : 'explore.locationOff')}</p>;
  return null;
}

function Section({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  const hintId = useId();
  return (
    <fieldset className="border-t border-border pt-4 first:border-t-0 first:pt-0 sun:border-t-2 sun:border-foreground sun:first:border-t-0"
      aria-describedby={hint ? hintId : undefined}>
      <legend className="mb-2 text-base leading-6 font-extrabold">{legend}</legend>
      <div className="flex flex-col gap-2">
        {hint && <p id={hintId} className={HINT}>{hint}</p>}
        {children}
      </div>
    </fieldset>
  );
}

const PILLS = 'flex flex-wrap gap-2';

/** The filter sheet: every filter in its own section. Choices apply at once; the footer closes it. */
function FilterSheetBody() {
  const tr = useT();
  const profile = useProfile((s) => s.profile);
  const { filters, order, toggle, setPrice, toggleKind, setDistance, setOrder } = useFilters();
  const name = useId();
  return (
    <div className="flex flex-col gap-4">
      <Section legend={tr('filter.section.open')}>
        <div className={PILLS}>
          <CheckPill checked={filters.openNow} onChange={() => toggle('openNow')}>{tr('filter.open')}</CheckPill>
        </div>
      </Section>

      <Section legend={tr('filter.section.diet')}>
        {isProfileEmpty(profile) ? (
          <p className="text-sm leading-5">
            {tr('filter.diet.needProfile')}{' '}
            <Link to="/welcome" className="inline-flex min-h-11 items-center font-bold text-foreground underline">{tr('filter.diet.setUp')}</Link>
          </p>
        ) : (
          <div className={PILLS}>
            <CheckPill checked={filters.fitsMe} onChange={() => toggle('fitsMe')}>{tr('filter.fits')}</CheckPill>
          </div>
        )}
      </Section>

      <Section legend={tr('filter.section.price')}>
        <div className={PILLS}>
          <RadioPill name={`${name}-price`} checked={filters.priceUnder === null} onChange={() => setPrice(null)}>{tr('filter.any')}</RadioPill>
          {PRICE_CAPS.map((cap) => (
            <RadioPill key={cap} name={`${name}-price`} checked={filters.priceUnder === cap} onChange={() => setPrice(cap)}>
              {tr('filter.under', { n: cap })}
            </RadioPill>
          ))}
        </div>
      </Section>

      <Section legend={tr('filter.section.kind')} hint={tr('filter.kind.hint')}>
        <div className={PILLS}>
          {FOOD_KINDS.map((art) => (
            <CheckPill key={art} checked={filters.kinds.includes(art)} onChange={() => toggleKind(art)}>
              <span lang={art === 'baguette' ? 'vi' : undefined}>{kindLabel(tr, art)}</span>
            </CheckPill>
          ))}
        </div>
      </Section>

      <Section legend={tr('filter.section.distance')} hint={tr('filter.distance.hint')}>
        <div className={PILLS}>
          <RadioPill name={`${name}-distance`} checked={filters.withinM === null} onChange={() => setDistance(null)}>{tr('filter.any')}</RadioPill>
          {DISTANCES.map((m) => (
            <RadioPill key={m} name={`${name}-distance`} checked={filters.withinM === m} onChange={() => setDistance(m)}>
              {distanceLabel(tr, m)}
            </RadioPill>
          ))}
        </div>
        <LocationNote need="distance" />
      </Section>

      <Section legend={tr('filter.section.order')} hint={tr('filter.order.hint')}>
        <div className={PILLS}>
          <RadioPill name={`${name}-order`} checked={order === 'fair'} onChange={() => setOrder('fair')}>{tr('explore.sort.fair')}</RadioPill>
          <RadioPill name={`${name}-order`} checked={order === 'nearest'} onChange={() => setOrder('nearest')}>{tr('explore.sort.nearest')}</RadioPill>
        </div>
        <LocationNote need="order" />
      </Section>
    </div>
  );
}

function FilterSheetFooter({ onDone }: { onDone: () => void }) {
  const tr = useT();
  const clear = useFilters((s) => s.clear);
  const n = useFilteredStalls(useListedStalls()).length;
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={clear}>{tr('filter.clearAll')}</Button>
      <Button variant="primary" className="flex-1" onClick={onDone}>
        {n === 1 ? tr('filter.show.one') : tr('filter.show', { n })}
      </Button>
    </div>
  );
}

/**
 * The filter bar of Home and Explore: a "Filters" button that opens the filter sheet and says how many
 * filters are on, then one chip per filter that is on (a tap turns it off). "Open now" and "Fits my diet"
 * (with a profile) stay in the bar as shortcuts while they are off.
 */
export function FilterBar() {
  const tr = useT();
  const [open, setOpen] = useState(false);
  const profile = useProfile((s) => s.profile);
  const { toggle, remove } = useFilters();
  const active = useActiveFilters();
  const n = active.length;
  const removable = (f: ActiveFilter) => {
    const label = labelOf(tr, f);
    return (
      <button key={f.key === 'kind' ? `kind-${f.art}` : f.key} type="button" aria-label={tr('filter.remove', { label })}
        onClick={() => remove(f)}
        className="outline-sun inline-flex min-h-11 items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-left text-sm leading-5 font-semibold text-background">
        <span lang={f.key === 'kind' && f.art === 'baguette' ? 'vi' : undefined}>{label}</span>
        <X size={16} className="shrink-0" aria-hidden="true" />
      </button>
    );
  };
  const shortcut = (key: 'openNow' | 'fitsMe', label: string) => (
    <Chip pressed={false} onToggle={() => toggle(key)}>{label}</Chip>
  );
  const isOn = (key: ActiveFilter['key']) => active.find((f) => f.key === key);
  const openNow = isOn('openNow');
  const fitsMe = isOn('fitsMe');
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-haspopup="dialog" aria-expanded={open}
          aria-label={n === 0 ? tr('filter.button.none') : tr('filter.button.label', { n })}
          onClick={() => setOpen(true)}
          className="outline-sun inline-flex min-h-11 items-center gap-1.5 rounded-full border border-input bg-card px-3.5 text-sm font-bold text-foreground sun:border-2 sun:border-foreground">
          <SlidersHorizontal size={16} className="shrink-0" aria-hidden="true" />
          {n === 0 ? tr('filter.button') : tr('filter.button.count', { n })}
        </button>
        {openNow ? removable(openNow) : shortcut('openNow', tr('filter.open'))}
        {fitsMe ? removable(fitsMe) : !isProfileEmpty(profile) && shortcut('fitsMe', tr('filter.fits'))}
        {active.filter((f) => f.key !== 'openNow' && f.key !== 'fitsMe').map(removable)}
      </div>
      {!open && <><LocationNote need="distance" /><LocationNote need="order" /></>}
      <Sheet open={open} onClose={() => setOpen(false)} title={tr('filter.title')}
        footer={<FilterSheetFooter onDone={() => setOpen(false)} />}>
        <FilterSheetBody />
      </Sheet>
    </div>
  );
}
