import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { rotateStalls, searchDishes } from '../../domain/catalog';
import { useT } from '../../i18n';
import {
  useAnyFilter, useDistances, useFilteredDishes, useFilteredStalls, useFilters, useListedDishes, useListedStalls, useOrderedStalls,
} from '../../state/useFilters';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { Button } from '../../ui/Button';
import { DishCard } from '../../ui/DishCard';
import { FilterBar } from '../../ui/FilterBar';
import { LazyStallMap } from '../../ui/LazyStallMap';
import { OfflineMap } from '../../ui/OfflineMap';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { StaleLine } from '../../ui/StaleLine';
import { StallGroups } from '../../ui/StallGroups';
import { StallRow } from '../../ui/StallRow';

type View = 'list' | 'map';
const VIEWS: View[] = ['list', 'map'];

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
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const listedStalls = useListedStalls();
  const listedDishes = useListedDishes();
  const dishes = useFilteredDishes(searchDishes(query, listedDishes, listedStalls));

  useEffect(() => {
    if ((location.state as { focus?: boolean } | null)?.focus) inputRef.current?.focus();
  }, [location.state]);

  // The fair order of the day, or nearest first; each group of StallGroups keeps that order.
  const stalls = useOrderedStalls(useFilteredStalls(rotateStalls(listedStalls, now)));
  // Shown only once the visitor has shared a location (by choosing a distance or "Nearest").
  const distances = useDistances(stalls);
  const pins = useFilteredStalls(listedStalls);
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
          <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input ref={inputRef} type="search" value={query}
            aria-label={tr('home.search')} placeholder={tr('home.search')}
            className="outline-sun block min-h-13 w-full rounded-full bg-band pr-13 pl-11 text-base text-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            onChange={(e) => setQuery(e.target.value)} />
          {query !== '' && (
            <button type="button" aria-label={tr('explore.clearSearch')} onClick={() => { setQuery(''); inputRef.current?.focus(); }}
              className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-border">
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <FilterBar />
        <div role="tablist" aria-label={tr('explore.view')} onKeyDown={onTabKey}
          className="outline-sun grid grid-cols-2 gap-1 rounded-full bg-band p-1">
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
            stalls.length > 0
              ? <StallGroups stalls={stalls} distances={distances} hideRest={filters.openNow} />
              : <NoStalls clear={clear} />
          )
        )}
        {view === 'map' && (
          <div className="flex flex-col gap-3">
            <p className={HINT}>{tr('explore.mapHint')}</p>
            {!online && <p className={HINT} role="status">{tr('map.offline')}</p>}
            <LazyStallMap stalls={pins} selectedId={selectedId} onSelect={setSelectedId} />
            <OfflineMap compact />
            {pins.length === 0 && <NoStalls clear={clear} />}
            {selected && <StallRow stall={selected} />}
          </div>
        )}
      </div>
    </main>
  );
}
