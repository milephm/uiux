import { ChevronRight, Info, Leaf, MapPin, Search, Settings, WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FOOD_KINDS, foodKindOf, heroDish, rotateStalls } from '../../domain/catalog';
import { AREA_LABEL, areaNear } from '../../domain/stallFacts';
import type { FoodKind } from '../../domain/types';
import { useDishes, useLatestUpdates } from '../../state/catalog';
import { displayStatus, isOpenCandidate } from '../../domain/status';
import { Photo } from '../../ui/Photo';
import { DishArt } from '../../ui/DishArt';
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
import { useOnline } from '../../state/useOnline';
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

/** Short names for the round kind buttons; the filter sheet keeps the long ones. */
const KIND_SHORT: Record<FoodKind, TKey> = {
  noodles: 'home.kind.noodles', banh_mi: 'home.kind.banh_mi', rice: 'home.kind.rice', snacks: 'home.kind.snacks', drinks_sweets: 'home.kind.drinks_sweets',
  rolls: 'home.kind.rolls', porridge: 'home.kind.porridge',
};

/** One round photo per kind of food: a tap turns that kind filter on or off. */
function KindCircles() {
  const tr = useT();
  const stalls = useListedStalls();
  const dishes = useDishes();
  const { filters, toggleKind } = useFilters();
  return (
    <div className="-mx-5 mt-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label={tr('filter.section.kind')}>
      {FOOD_KINDS.map((kind) => {
        const ids = new Set(stalls.filter((s) => foodKindOf(s) === kind).map((s) => s.id));
        const dish = dishes.find((d) => ids.has(d.stallId) && d.photo && d.photo.kind !== 'logo');
        const on = filters.kinds.includes(kind);
        return (
          <button key={kind} type="button" aria-pressed={on} onClick={() => toggleKind(kind)}
            className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center">
            <span className={`block size-16 rounded-full border-[3px] p-0.5 ${on ? 'border-pop' : 'border-border'}`}>
              <Photo photo={dish?.photo} alt="" size="thumb" fallback={<DishArt art="bowl" />} className="size-full rounded-full" />
            </span>
            <span className={`text-xs leading-4 ${on ? 'font-extrabold' : 'font-bold'}`} lang={kind === 'banh_mi' ? 'vi' : undefined}>{tr(KIND_SHORT[kind])}</span>
          </button>
        );
      })}
    </div>
  );
}

const QUIET_ROW = 'flex min-h-12 items-center justify-between gap-3 border-b border-border py-3 font-semibold text-foreground no-underline sun:border-b-2';

export default function Home() {
  const tr = useT();
  const navigate = useNavigate();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  const { filters, clear, applyDefaults } = useFilters();
  const here = useFilters((st) => st.here);
  const updates = useLatestUpdates();
  const now = useNow();
  const offlineReady = useOfflineReady();
  const online = useOnline();
  const listed = useListedStalls();
  const filtered = useFilteredDishes();
  const dishes = useSortedForNow(filtered);
  const stalls = useFilteredStalls(rotateStalls(listed, now));
  const distances = useDistances(stalls);
  const hero = heroDish(dishes);
  const tiles = hero ? dishes.filter((d) => d.id !== hero.id) : dishes;
  const toExplore = () => navigate('/explore', { state: { focus: true } });
  const OfflineIcon = offlineReady ? WifiOff : Info;
  // The first time Home opens, it starts on "Open now" (if anything is open) and "Fits my diet" (if there is a profile).
  const anyOpen = listed.some((st) => isOpenCandidate(displayStatus(st, updates.find((u) => u.stallId === st.id), now).state));
  const hasProfile = !isProfileEmpty(profile);
  useEffect(() => {
    if (listed.length > 0) applyDefaults({ openNow: anyOpen, fitsMe: hasProfile });
  }, [listed.length, anyOpen, hasProfile, applyDefaults]);
  const area = areaNear(listed, here);
  const place = area !== null && area !== 'other' ? tr('home.place.area', { area: AREA_LABEL[area][lang] }) : tr('home.place');

  return (
    <main className="pb-bottom">
      <header className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h1 className="flex items-center gap-1 text-[0.8125rem] leading-5 font-bold text-muted-foreground">
            <MapPin size={15} className="shrink-0 text-primary" strokeWidth={2.6} aria-hidden="true" />{place}
          </h1>
          <p className="mt-0.5 text-[1.75rem] leading-[1.1] font-black tracking-tight hyphens-auto [overflow-wrap:anywhere]">{tr(`home.greet.${mealOf(now)}` as TKey)}</p>
        </div>
        <div className="flex shrink-0 items-start gap-1.5">
          <Link to="/welcome/profile" className="flex max-w-20 flex-col items-center gap-0.5 text-center no-underline">
            <span aria-hidden="true" className="outline-sun grid size-12 place-items-center rounded-full bg-ok-tint text-ok"><Leaf size={22} strokeWidth={2.4} /></span>
            <span className="line-clamp-2 text-[0.6875rem] leading-[0.875rem] font-extrabold text-ok">
              {isProfileEmpty(profile) ? tr('home.profile.empty') : profileSummary(profile, lang, tr)}
            </span>
          </Link>
          <Link to="/settings" aria-label={tr('settings.title')}
            className="outline-sun grid size-12 shrink-0 place-items-center rounded-full bg-band text-foreground no-underline">
            <Settings size={22} strokeWidth={2.4} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="px-5">
        <div className="mt-4 flex flex-col gap-3">
          {/* The search field hands over to Explore, which does the searching. */}
          <FilterBar leading={(
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input type="search" readOnly aria-label={tr('home.search')} placeholder={tr('home.search')}
                className="outline-sun block min-h-13 w-full cursor-pointer rounded-full bg-band pr-4 pl-11 text-base text-foreground placeholder:text-muted-foreground"
                onClick={toExplore} onKeyDown={(e) => { if (e.key === 'Enter') toExplore(); }} />
            </div>
          )} />
          <StaleLine />
          {(!offlineReady || !online) && (
            <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
              <OfflineIcon size={14} className="shrink-0" aria-hidden="true" />
              <span>{tr(offlineReady ? 'home.offline' : 'home.loaded', { n: listed.length })}</span>
            </p>
          )}
        </div>
        <KindCircles />
        {hero && <div className="mt-6"><HeroDish dish={hero} meal={mealOf(now)} /></div>}

        {stalls.length > 0
          ? <StallGroups stalls={stalls} distances={distances} hideRest={filters.openNow} variant="home" />
          : <p className="mt-6 text-lg font-bold">{tr('home.noStalls')}</p>}

        {dishes.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <p className="text-lg font-bold">{tr('home.empty')}</p>
            <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
          </div>
        ) : tiles.length > 0 && (
          <section aria-labelledby="home-more">
            <h2 id="home-more" className="mt-7 mb-3 text-xl leading-6 font-black tracking-tight">
              {tr(hero ? 'home.more' : 'home.right')}
            </h2>
            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none]">
              {tiles.map((d) => <DishTile key={d.id} dish={d} />)}
            </div>
          </section>
        )}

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
