import { Link } from 'react-router-dom';
import { platePhoto, stallPriceRange } from '../domain/catalog';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useDishesOfStall } from '../state/catalog';
import { useSettings } from '../state/stores';
import { DishArt } from './DishArt';
import { formatDistanceIn, formatPrice } from './format';
import { Photo } from './Photo';
import { StatusLine } from './StatusLine';
import { cn } from '@/lib/utils';

/**
 * A stall in a list: photo, name, kind and price range, one status line, then its number and where it is.
 * `distanceM` is shown only when the caller knows the visitor's location. `dimmed`: for stalls that are not open now.
 * `variant="home"` is the Home layout: the kind under the name, the price range on the right, no street address.
 */
export function StallRow({ stall, distanceM, dimmed = false, variant = 'list' }: {
  stall: Stall; distanceM?: number; dimmed?: boolean; variant?: 'list' | 'home';
}) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const dishes = useDishesOfStall(stall.id);
  const range = stallPriceRange(dishes);
  const kind = stall.kind[lang];
  const where = stall.landmark[lang];
  const home = variant === 'home';
  return (
    <Link to={`/stall/${stall.id}`} className="flex items-center gap-3.5 border-b border-border py-3 text-foreground no-underline sun:border-b-2">
      <Photo photo={platePhoto(stall, dishes)} alt={stall.name} size="thumb" fallback={<DishArt art={stall.art} />}
        className={cn('outline-sun size-19 shrink-0 rounded-full shadow-[0_6px_14px_rgb(0_0_0/0.12)]', dimmed && 'opacity-60 sun:opacity-100')} />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span className="text-base leading-5 font-extrabold" lang="vi">{stall.name}</span>
        <span className="text-[0.8125rem] leading-5 text-muted-foreground">
          {home || !range ? kind : tr('stall.kindPrice', { kind, price: formatPrice(range) })}
        </span>
        <StatusLine stall={stall} />
        {home ? (
          distanceM !== undefined && <span className="text-[0.8125rem] leading-5 text-muted-foreground">{formatDistanceIn(lang, distanceM)}</span>
        ) : (
          <span className="text-[0.8125rem] leading-5 text-muted-foreground">
            {distanceM === undefined
              ? tr('stall.place', { n: stall.number, where })
              : tr('stall.placeFar', { n: stall.number, where, distance: formatDistanceIn(lang, distanceM) })}
          </span>
        )}
      </span>
      {home && range && <span className="shrink-0 self-start pt-1 text-base leading-5 font-extrabold">{formatPrice(range)}</span>}
    </Link>
  );
}
