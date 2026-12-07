import { ChevronRight, Info, MapPin, Search, Settings, WifiOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { heroDish, rotateStalls } from '../../domain/catalog';
import { avoided, isProfileEmpty, others } from '../../domain/diet';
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
  for (const t of others(profile)) parts.push(tr('home.profile.no', { item: t }));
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
      <header className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-1 text-[0.8125rem] leading-5 font-bold text-muted-foreground">
            <MapPin size={15} className="shrink-0 text-primary" strokeWidth={2.6} aria-hidden="true" />{tr('home.place')}
          </h1>
          <p className="mt-0.5 text-[1.75rem] leading-[1.1] font-black tracking-tight">{tr(`home.greet.${mealOf(now)}` as TKey)}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
            <OfflineIcon size={14} className="shrink-0" aria-hidden="true" />
            <span>{tr(offlineReady ? 'home.offline' : 'home.loaded', { n: listed.length })}</span>
          </p>
          <Link to="/welcome"
            className="outline-sun mt-2.5 inline-flex min-h-11 items-center rounded-full bg-ok-tint px-4 text-xs leading-4 font-extrabold text-ok no-underline">
            {isProfileEmpty(profile) ? tr('home.profile.empty') : profileSummary(profile, lang, tr)}
          </Link>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Link to="/settings" aria-label={tr('settings.title')}
            className="outline-sun grid size-11 place-items-center rounded-full bg-band text-foreground">
            <Settings size={20} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="px-4">
        {/* The search field hands over to Explore, which does the searching. */}
        <div className="mt-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input type="search" readOnly aria-label={tr('home.search')} placeholder={tr('home.search')}
              className="outline-sun block min-h-13 w-full cursor-pointer rounded-full bg-band pr-4 pl-11 text-base text-foreground placeholder:text-muted-foreground"
              onClick={toExplore} onKeyDown={(e) => { if (e.key === 'Enter') toExplore(); }} />
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          <StaleLine />
          <FilterBar />
        </div>
        {hero && <div className="mt-5"><HeroDish dish={hero} meal={mealOf(now)} /></div>}

        {dishes.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <p className="text-lg font-bold">{tr('home.empty')}</p>
            <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
          </div>
        ) : tiles.length > 0 && (
          <section aria-labelledby="home-more">
            <h2 id="home-more" className="mt-6 mb-3 text-xl leading-6 font-black tracking-tight">
              {tr(hero ? 'home.more' : 'home.right')}
            </h2>
            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none]">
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
