import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { rotateStalls, searchDishes } from '../../domain/catalog';
import type { Stall } from '../../domain/types';
import { useT } from '../../i18n';
import { LISTED_DISHES, LISTED_STALLS, useFilteredDishes, useFilteredStalls, useFilters } from '../../state/useFilters';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { DishCard } from '../../ui/DishCard';
import { DistrictMap } from '../../ui/DistrictMap';
import { FilterChips } from '../../ui/FilterChips';
import { StallRow } from '../../ui/StallRow';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Chip } from '../../ui/Chip';
import './visitor.css';

type View = 'list' | 'map';
type Sort = 'fair' | 'nearest';
type Here = { lat: number; lng: number };

const distance = (a: Here, s: Stall): number => (a.lat - s.geo.lat) ** 2 + (a.lng - s.geo.lng) ** 2;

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
  const clear = useFilters((s) => s.clear);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('list');
  const [sort, setSort] = useState<Sort>('fair');
  const [here, setHere] = useState<Here | null>(null);
  const [locationOff, setLocationOff] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const dishes = useFilteredDishes(searchDishes(query, LISTED_DISHES));
  const matching = useFilteredDishes();

  useEffect(() => {
    if ((location.state as { focus?: boolean } | null)?.focus) inputRef.current?.focus();
  }, [location.state]);

  const chooseFair = () => { setSort('fair'); setLocationOff(false); };
  const chooseNearest = () => {
    if (!('geolocation' in navigator)) { setLocationOff(true); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setHere({ lat: p.coords.latitude, lng: p.coords.longitude }); setSort('nearest'); setLocationOff(false); },
      () => { setSort('fair'); setLocationOff(true); },
    );
  };

  const fair = useFilteredStalls(rotateStalls(LISTED_STALLS, now), matching);
  const stalls = sort === 'nearest' && here ? [...fair].sort((a, b) => distance(here, a) - distance(here, b)) : fair;
  const pins = useFilteredStalls(LISTED_STALLS, matching);
  const selected = pins.find((s) => s.id === selectedId);
  const searching = query.trim() !== '';

  return (
    <main className="screen vis">
      <ScreenHeader title={tr('nav.explore')} />
      <input
        ref={inputRef} type="search" className="vis-search" value={query}
        aria-label={tr('home.search')} placeholder={tr('home.search')}
        onChange={(e) => setQuery(e.target.value)}
      />
      <FilterChips />
      <div className="vis-tabs" role="tablist" aria-label={tr('explore.view')}>
        {(['list', 'map'] as const).map((v) => (
          <button key={v} type="button" role="tab" className="vis-tab" aria-selected={view === v}
            onClick={() => setView(v)}>
            {tr(v === 'list' ? 'explore.list' : 'explore.map')}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {view === 'list' && (
          searching ? (
            dishes.length > 0 ? (
              <div className="vis-list">{dishes.map((d) => <DishCard key={d.id} dish={d} />)}</div>
            ) : (
              <div className="vis-empty">
                <p className="vis-empty__title">{tr('explore.noDishes')}</p>
                <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
              </div>
            )
          ) : (
            <>
              <div className="vis-sort" role="group" aria-label={tr('explore.sort')}>
                <Chip pressed={sort === 'fair'} onToggle={chooseFair}>{tr('explore.sort.fair')}</Chip>
                <Chip pressed={sort === 'nearest'} onToggle={chooseNearest}>{tr('explore.sort.nearest')}</Chip>
              </div>
              {locationOff && <p className="vis-hint" role="status">{tr('explore.locationOff')}</p>}
              {stalls.length > 0
                ? <div className="vis-list">{stalls.map((s) => <StallRow key={s.id} stall={s} />)}</div>
                : <NoStalls clear={clear} />}
            </>
          )
        )}
        {view === 'map' && (
          <div className="vis-list">
            <p className="vis-hint">{tr('explore.mapHint')}</p>
            <DistrictMap stalls={pins} selectedId={selectedId} onSelect={setSelectedId} />
            {pins.length === 0 && <NoStalls clear={clear} />}
            {selected && <StallRow stall={selected} />}
          </div>
        )}
      </div>
    </main>
  );
}
