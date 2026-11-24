import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { rotateStalls, searchDishes, sortByDistance } from '../../domain/catalog';
import { distanceM } from '../../domain/geo';
import type { LatLng } from '../../domain/geo';
import { useT } from '../../i18n';
import { useAnyFilter, useFilteredDishes, useFilteredStalls, useFilters, useListedDishes, useListedStalls } from '../../state/useFilters';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { DishCard } from '../../ui/DishCard';
import { FilterChips } from '../../ui/FilterChips';
import { LazyStallMap } from '../../ui/LazyStallMap';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { StaleLine } from '../../ui/StaleLine';
import { StallGroups } from '../../ui/StallGroups';
import { StallRow } from '../../ui/StallRow';

type View = 'list' | 'map';
const VIEWS: View[] = ['list', 'map'];
type Sort = 'fair' | 'nearest';

const LOCATION_TIMEOUT_MS = 8000;
const HINT = 'text-sm text-muted-foreground';

function Empty({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 flex flex-col items-start gap-3">
      <p className="text-lg font-bold">{text}</p>
      {children}
    </div>
  );
}

function NoStalls({ clear }: { clear: () => void }) {
  const tr = useT();
  return (
    <Empty text={tr('home.noStalls')}>
      <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
    </Empty>
  );
}

export default function Explore() {
  const tr = useT();
  const location = useLocation();
  const now = useNow();
  const online = useOnline();
  const { filters, clear } = useFilters();
  const anyFilter = useAnyFilter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('list');
  const [sort, setSort] = useState<Sort>('fair');
  const [here, setHere] = useState<LatLng | null>(null);
  const [locationOff, setLocationOff] = useState(false);
  const [locating, setLocating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const listedStalls = useListedStalls();
  const listedDishes = useListedDishes();
  const dishes = useFilteredDishes(searchDishes(query, listedDishes, listedStalls));
  const matching = useFilteredDishes();

  useEffect(() => {
    if ((location.state as { focus?: boolean } | null)?.focus) inputRef.current?.focus();
  }, [location.state]);

  const chooseFair = () => { setSort('fair'); setLocationOff(false); setLocating(false); };
  const chooseNearest = () => {
    if (!('geolocation' in navigator)) { setLocationOff(true); return; }
    setLocating(true);
    setLocationOff(false);
    navigator.geolocation.getCurrentPosition(
      (p) => { setHere({ lat: p.coords.latitude, lng: p.coords.longitude }); setSort('nearest'); setLocating(false); },
      () => { setSort('fair'); setLocating(false); setLocationOff(true); },
      { timeout: LOCATION_TIMEOUT_MS },
    );
  };

  const fair = useFilteredStalls(rotateStalls(listedStalls, now), matching);
  const nearest = sort === 'nearest' && here !== null;
  const stalls = nearest ? sortByDistance(fair, here) : fair;
  // Distances are shown only once the visitor has asked for "Nearest" and shared a location.
  const distances = useMemo(
    () => (nearest ? Object.fromEntries(fair.map((s) => [s.id, distanceM(here, s.geo)])) : undefined),
    [nearest, here, fair],
  );
  const pins = useFilteredStalls(listedStalls, matching);
  const selected = pins.find((s) => s.id === selectedId);
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = VIEWS[(VIEWS.indexOf(view) + (e.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length]!;
    setView(next);
    document.getElementById(`explore-tab-${next}`)?.focus();
  };
  const searching = query.trim() !== '';

  return (
    <main className="px-4 pt-2 pb-bottom">
      <ScreenHeader title={tr('nav.explore')} />
      <div className="flex flex-col gap-3">
        <StaleLine />
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input ref={inputRef} type="search" value={query}
            aria-label={tr('home.search')} placeholder={tr('home.search')}
            className="outline-sun block min-h-12 w-full rounded-xl bg-band pr-4 pl-10 text-base text-foreground placeholder:text-muted-foreground"
            onChange={(e) => setQuery(e.target.value)} />
        </div>
        <FilterChips />
        <div role="tablist" aria-label={tr('explore.view')} onKeyDown={onTabKey}
          className="outline-sun grid grid-cols-2 gap-1 rounded-xl bg-band p-1">
          {VIEWS.map((v) => (
            <button key={v} id={`explore-tab-${v}`} type="button" role="tab"
              aria-selected={view === v} aria-controls="explore-panel" tabIndex={view === v ? 0 : -1}
              className="min-h-11 rounded-lg text-sm font-bold text-muted-foreground aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm sun:aria-selected:border-2 sun:aria-selected:border-foreground"
              onClick={() => setView(v)}>
              {tr(v === 'list' ? 'explore.list' : 'explore.map')}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" id="explore-panel" aria-labelledby={`explore-tab-${view}`} className="mt-3">
        {view === 'list' && (
          searching ? (
            dishes.length > 0 ? (
              <div>{dishes.map((d) => <DishCard key={d.id} dish={d} row />)}</div>
            ) : (
              <Empty text={tr(anyFilter ? 'explore.noDishes' : 'explore.noDishesWord')}>
                {anyFilter
                  ? <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
                  : <Button variant="secondary" onClick={() => { setQuery(''); inputRef.current?.focus(); }}>{tr('explore.clearSearch')}</Button>}
              </Empty>
            )
          ) : (
            <>
              <div className="flex flex-wrap gap-2" role="group" aria-label={tr('explore.sort')}>
                <Chip pressed={sort === 'fair'} onToggle={chooseFair}>{tr('explore.sort.fair')}</Chip>
                <Chip pressed={sort === 'nearest'} onToggle={chooseNearest}>{tr('explore.sort.nearest')}</Chip>
              </div>
              {(locationOff || locating) && (
                <p className={`mt-2 ${HINT}`} role="status">{tr(locating ? 'explore.locating' : 'explore.locationOff')}</p>
              )}
              {stalls.length > 0
                ? <StallGroups stalls={stalls} distances={distances} hideRest={filters.openNow} />
                : <NoStalls clear={clear} />}
            </>
          )
        )}
        {view === 'map' && (
          <div className="flex flex-col gap-3">
            <p className={HINT}>{tr('explore.mapHint')}</p>
            {!online && <p className={HINT} role="status">{tr('map.offline')}</p>}
            <LazyStallMap stalls={pins} selectedId={selectedId} onSelect={setSelectedId} />
            {pins.length === 0 && <NoStalls clear={clear} />}
            {selected && <StallRow stall={selected} />}
          </div>
        )}
      </div>
    </main>
  );
}
