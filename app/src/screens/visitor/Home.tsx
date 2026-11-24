import { ChevronRight, Info, Search, Settings, WifiOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { heroDish, rotateStalls } from '../../domain/catalog';
import { avoided, isProfileEmpty } from '../../domain/diet';
import { PRESETS, SUBSTANCES } from '../../domain/substances';
import { vnMinutes } from '../../domain/time';
import type { Lang, Profile } from '../../domain/types';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useGuideSheet } from '../../state/guideSheet';
import { useProfile, useSettings } from '../../state/stores';
import { useDistances, useFilteredDishes, useFilteredStalls, useFilters, useListedStalls, useSortedForNow } from '../../state/useFilters';
import { useNow } from '../../state/useNow';
import { useOfflineReady } from '../../state/useOfflineReady';
import { Button } from '../../ui/Button';
import { DishTile } from '../../ui/DishTile';
import { FilterBar } from '../../ui/FilterBar';
import { HeroDish } from '../../ui/HeroDish';
import type { Meal } from '../../ui/HeroDish';
import { StaleLine } from '../../ui/StaleLine';
import { StallGroups } from '../../ui/StallGroups';
import { cn } from '@/lib/utils';

function mealOf(now: Date): Meal {
  const m = vnMinutes(now);
  if (m < 10 * 60 + 30) return 'breakfast';
  if (m < 14 * 60) return 'lunch';
  if (m < 17 * 60 + 30) return 'snack';
  return 'dinner';
}

/** "Vegetarian · No peanuts": the preset, then anything else avoided. */
function profileSummary(profile: Profile, lang: Lang, tr: ReturnType<typeof useT>): string {
  const parts: string[] = [];
  const covered = profile.preset ? PRESETS[profile.preset] : [];
  if (profile.preset) parts.push(tr(`welcome.preset.${profile.preset}` as TKey));
  for (const s of avoided(profile)) {
    if (!covered.includes(s)) parts.push(tr('home.profile.no', { item: SUBSTANCES[s][lang] }));
  }
  return parts.join(' · ');
}

const QUIET_ROW = 'flex min-h-12 items-center justify-between gap-3 border-b border-border py-3 font-semibold text-foreground no-underline sun:border-b-2';

export default function Home() {
  const tr = useT();
  const navigate = useNavigate();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  const { filters, clear } = useFilters();
  const now = useNow();
  const offlineReady = useOfflineReady();
  const listed = useListedStalls();
  const filtered = useFilteredDishes();
  const dishes = useSortedForNow(filtered);
  const stalls = useFilteredStalls(rotateStalls(listed, now));
  const distances = useDistances(stalls);
  const hero = heroDish(dishes);
  const tiles = hero ? dishes.filter((d) => d.id !== hero.id) : dishes;
  const toExplore = () => navigate('/explore', { state: { focus: true } });
  const OfflineIcon = offlineReady ? WifiOff : Info;

  return (
    <main className="pb-bottom">
      <div className="relative">
        {hero && <HeroDish dish={hero} meal={mealOf(now)} />}
        {/* The header lies over the hero when there is one; the profile chip and Settings are links of their own. */}
        <header className={cn('flex items-start justify-between gap-3 px-4 pt-3',
          hero && 'absolute inset-x-0 top-0 text-overlay-foreground sun:bg-overlay sun:pb-3')}>
          <div className="min-w-0">
            <h1 className="text-[1.0625rem] leading-6 font-extrabold">{tr('home.place')}</h1>
            <p className={cn('flex items-center gap-1.5 text-xs leading-4', !hero && 'text-muted-foreground')}>
              <OfflineIcon size={14} className="shrink-0" aria-hidden="true" />
              <span>{tr(offlineReady ? 'home.offline' : 'home.loaded', { n: listed.length })}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/welcome"
              className="outline-sun inline-flex min-h-11 max-w-40 items-center rounded-full bg-card px-3.5 text-xs leading-4 font-bold text-foreground no-underline shadow-float">
              {isProfileEmpty(profile) ? tr('home.profile.empty') : profileSummary(profile, lang, tr)}
            </Link>
            <Link to="/settings" aria-label={tr('settings.title')}
              className="outline-sun grid size-11 place-items-center rounded-full bg-card text-foreground shadow-float">
              <Settings size={20} aria-hidden="true" />
            </Link>
          </div>
        </header>
      </div>

      <div className="px-4">
        {/* The search field overlaps the bottom of the hero. It hands over to Explore, which does the searching. */}
        <div className={cn('relative z-10', hero ? '-mt-6' : 'mt-4')}>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" readOnly aria-label={tr('home.search')} placeholder={tr('home.search')}
            className="outline-sun block min-h-12 w-full cursor-pointer rounded-xl bg-card pr-4 pl-10 text-base text-foreground shadow-float placeholder:text-muted-foreground"
            onClick={toExplore} onKeyDown={(e) => { if (e.key === 'Enter') toExplore(); }} />
        </div>
        <div className="mt-3 flex flex-col gap-3">
          <StaleLine />
          <FilterBar />
        </div>

        {dishes.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <p className="text-lg font-bold">{tr('home.empty')}</p>
            <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
          </div>
        ) : tiles.length > 0 && (
          <section aria-labelledby="home-more">
            <h2 id="home-more" className="mt-5 mb-2.5 text-lg leading-6 font-extrabold tracking-tight">
              {tr(hero ? 'home.more' : 'home.right')}
            </h2>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {tiles.map((d) => <DishTile key={d.id} dish={d} />)}
            </div>
          </section>
        )}

        {stalls.length > 0
          ? <StallGroups stalls={stalls} distances={distances} hideRest={filters.openNow} />
          : <p className="mt-6 text-lg font-bold">{tr('home.noStalls')}</p>}

        <nav className="mt-6" aria-label={tr('home.moreLinks')}>
          <button type="button" className={`${QUIET_ROW} w-full cursor-pointer text-left`} onClick={() => useGuideSheet.getState().setOpen(true)}>
            {tr('home.guide')}<ChevronRight size={20} aria-hidden="true" />
          </button>
          <Link to="/tour" className={QUIET_ROW}>{tr('home.tour')}<ChevronRight size={20} aria-hidden="true" /></Link>
        </nav>
      </div>
    </main>
  );
}
