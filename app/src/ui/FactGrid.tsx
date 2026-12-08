import type { ReactNode } from 'react';
import { Flame } from 'lucide-react';
import { isConfirmed } from '../domain/diet';
import { SUBSTANCES, inOrder } from '../domain/substances';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import type { TKey } from '../i18n';
import { useSettings } from '../state/stores';

function brothKey(dish: Dish): TKey {
  if (!isConfirmed(dish)) return 'dish.broth.unknown';
  return dish.contains.includes('bone_broth') ? 'dish.broth.yes' : 'dish.broth.no';
}

function fishSauceKey(dish: Dish): TKey {
  if (!isConfirmed(dish)) return 'dish.fishSauce.unknown';
  if (!dish.contains.includes('fish_sauce')) return 'dish.fishSauce.no';
  return dish.removable.includes('fish_sauce') ? 'dish.fishSauce.removable' : 'dish.fishSauce.yes';
}

/** "Broth: bone broth" as its label and its answer, with the answer's first letter in upper case. */
function split(sentence: string): { label: string; value: string } {
  const at = sentence.indexOf(': ');
  if (at < 0) return { label: '', value: sentence };
  const value = sentence.slice(at + 2);
  return { label: sentence.slice(0, at), value: value.charAt(0).toLocaleUpperCase() + value.slice(1) };
}

function Tile({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div data-testid={`fact-${id}`} className="outline-sun rounded-[1.25rem] bg-band px-3.5 py-3">
      <dt className="text-[0.6875rem] leading-4 font-bold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-0.5 text-[0.9375rem] leading-5 font-extrabold">{children}</dd>
    </div>
  );
}

/**
 * The four facts a visitor checks first on a dish: fish sauce, broth, spice and what it contains.
 * An unconfirmed dish says "not confirmed" where the stall has not confirmed it; it never claims an absence.
 */
export function FactGrid({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const fishSauce = split(tr(fishSauceKey(dish)));
  const broth = split(tr(brothKey(dish)));
  const confirmed = isConfirmed(dish);
  // What the stall wrote about the dish is used only once the dish is confirmed: an unconfirmed dish never states an absence.
  const facts = confirmed ? dish.facts : undefined;
  const names = inOrder(dish.contains).map((s) => SUBSTANCES[s][lang]).join(', ');
  const contains = dish.contains.length > 0
    ? split(tr('dish.contains', { list: names }))
    : split(tr('dish.contains.unknown'));
  return (
    <dl className="grid grid-cols-2 gap-2">
      <Tile id="fish-sauce" label={fishSauce.label}>{facts?.fishSauce?.[lang] ?? fishSauce.value}</Tile>
      <Tile id="broth" label={broth.label}>{facts?.broth?.[lang] ?? broth.value}</Tile>
      <Tile id="spice" label={tr('dish.spice')}>
        <span className="inline-flex items-center gap-1">
          {Array.from({ length: dish.spice }, (_, i) => <Flame key={i} size={14} aria-hidden="true" />)}
          {tr(`dish.spice.${dish.spice}` as TKey)}
          {facts?.spiceNote !== undefined && ` · ${facts.spiceNote[lang]}`}
        </span>
      </Tile>
      <Tile id="contains" label={contains.label}>
        {dish.contains.length > 0 || !confirmed ? contains.value : tr('dish.contains.none')}
        {dish.contains.length > 0 && !confirmed && ` ${tr('dish.notConfirmed')}`}
      </Tile>
    </dl>
  );
}
