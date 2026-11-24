import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { rotateStalls, searchDishes, sortByDistance } from '../../domain/catalog';
import type { LatLng } from '../../domain/geo';
import { useT } from '../../i18n';
import { useAnyFilter, useFilteredDishes, useFilteredStalls, useFilters, useListedDishes, useListedStalls } from '../../state/useFilters';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { Button } from '../../ui/Button';
import { DishCard } from '../../ui/DishCard';
import { FilterChips } from '../../ui/FilterChips';
import { LazyStallMap } from '../../ui/LazyStallMap';
import { StallRow } from '../../ui/StallRow';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Chip } from '../../ui/Chip';
import { StaleLine } from '../../ui/StaleLine';
import './visitor.css';

type View = 'list' | 'map';
const VIEWS: View[] = ['list', 'map'];
type Sort = 'fair' | 'nearest';

const LOCATION_TIMEOUT_MS = 8000;

function NoStalls({ clear }: { clear: () => void }) {
  const tr = useT();
  return (
    <div className="vis-empty">
      <p className="vis-empty__title">{tr('home.noStalls')}</p>
      <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
    </div>
  );
}

export default function Explore() {
  const tr = useT();
  const location = useLocation();
  const now = useNow();
  const online = useOnline();
  const clear = useFilters((s) => s.clear);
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
  const stalls = sort === 'nearest' && here ? sortByDistance(fair, here) : fair;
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
    <main className="screen vis">
      <ScreenHeader title={tr('nav.explore')} />
      <StaleLine />
      <input
        ref={inputRef} type="search" className="vis-search" value={query}
        aria-label={tr('home.search')} placeholder={tr('home.search')}
        onChange={(e) => setQuery(e.target.value)}
      />
      <FilterChips />
      <div className="vis-tabs" role="tablist" aria-label={tr('explore.view')} onKeyDown={onTabKey}>
        {VIEWS.map((v) => (
          <button key={v} id={`explore-tab-${v}`} type="button" role="tab" className="vis-tab"
            aria-selected={view === v} aria-controls="explore-panel" tabIndex={view === v ? 0 : -1}
            onClick={() => setView(v)}>
            {tr(v === 'list' ? 'explore.list' : 'explore.map')}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="explore-panel" aria-labelledby={`explore-tab-${view}`}>
        {view === 'list' && (
          searching ? (
            dishes.length > 0 ? (
              <div className="vis-list">{dishes.map((d) => <DishCard key={d.id} dish={d} row />)}</div>
            ) : (
              <div className="vis-empty">
                <p className="vis-empty__title">{tr(anyFilter ? 'explore.noDishes' : 'explore.noDishesWord')}</p>
                {anyFilter
                  ? <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
                  : <Button variant="secondary" onClick={() => { setQuery(''); inputRef.current?.focus(); }}>{tr('explore.clearSearch')}</Button>}
              </div>
            )
          ) : (
            <>
              <div className="vis-sort" role="group" aria-label={tr('explore.sort')}>
                <Chip pressed={sort === 'fair'} onToggle={chooseFair}>{tr('explore.sort.fair')}</Chip>
                <Chip pressed={sort === 'nearest'} onToggle={chooseNearest}>{tr('explore.sort.nearest')}</Chip>
              </div>
              {(locationOff || locating) && (
                <p className="vis-hint" role="status">{tr(locating ? 'explore.locating' : 'explore.locationOff')}</p>
              )}
              {stalls.length > 0
                ? <div className="vis-list">{stalls.map((s) => <StallRow key={s.id} stall={s} />)}</div>
                : <NoStalls clear={clear} />}
            </>
          )
        )}
        {view === 'map' && (
          <div className="vis-list">
            <p className="vis-hint">{tr('explore.mapHint')}</p>
            {!online && <p className="vis-hint" role="status">{tr('map.offline')}</p>}
            <LazyStallMap stalls={pins} selectedId={selectedId} onSelect={setSelectedId} />
            {pins.length === 0 && <NoStalls clear={clear} />}
            {selected && <StallRow stall={selected} />}
          </div>
        )}
      </div>
    </main>
  );
}
