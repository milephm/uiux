import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Camera, Flag, HandCoins, MapPin, Share2 } from 'lucide-react';
import { distanceM, routeStart } from '../../domain/geo';
import type { LatLng } from '../../domain/geo';
import type { Stall } from '../../domain/types';
import { patternSentence } from '../../domain/status';
import { vnTime } from '../../domain/time';
import { useT } from '../../i18n';
import { useCatalog, useDishesOfStall, useStall } from '../../state/catalog';
import { fetchWalkRoute, useRoutes } from '../../state/routes';
import type { RouteFrom, WalkRoute } from '../../state/routes';
import { useSaved, useSettings } from '../../state/stores';
import { BusyChart } from '../../ui/BusyChart';
import { Button } from '../../ui/Button';
import { DemoLine } from '../../ui/DemoLine';
import { DishArt } from '../../ui/DishArt';
import { FitBadge } from '../../ui/FitBadge';
import { formatDate, formatDistanceIn, formatPrice } from '../../ui/format';
import { LazyStallMap } from '../../ui/LazyStallMap';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { StaleLine } from '../../ui/StaleLine';
import { StatusLine } from '../../ui/StatusLine';
import NotFound from './NotFound';
import { ReportSheet } from './ReportSheet';
import { useShare } from './share';
import { useOnline } from '../../state/useOnline';
import './visitor.css';

const noop = () => undefined;
const LOCATION_TIMEOUT_MS = 8000;

export default function StallPage() {
  const { stallId } = useParams();
  const stall = useStall(stallId ?? '');
  if (!stall || !stall.listed) return <NotFound />;
  return <StallDetail stall={stall} />;
}

function StallDetail({ stall }: { stall: Stall }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const saved = useSaved((s) => s.ids.includes(stall.id));
  const toggle = useSaved((s) => s.toggle);
  const [reporting, setReporting] = useState(false);
  const { feedback, share } = useShare(stall.name);
  const dishes = useDishesOfStall(stall.id);

  return (
    <main className="screen vis">
      <ScreenHeader title={stall.name} titleLang="vi" back />
      <StaleLine />
      {stall.demo && <DemoLine />}
      <p className="vis-intro">{tr('stall.line', { n: stall.number, kind: stall.kind[lang] })}</p>
      <StatusLine stall={stall} />
      <p>{patternSentence(lang, stall)}</p>
      <p className="vis-hint">{tr(stall.demo ? 'stall.collectedOn' : 'stall.confirmedOn', { date: formatDate(lang, stall.dataConfirmedOn) })}</p>
      <BusyChart stall={stall} />

      <section aria-labelledby="stall-dishes" className="vis">
        <h2 id="stall-dishes" className="vis-section-title">{tr('stall.dishes')}</h2>
        <ul className="vis-list vis-plain">
          {dishes.map((dish) => (
            <li key={dish.id}>
              <Link to={`/dish/${dish.id}`} className="vis-dish-row">
                <span className="vis-dish-row__art"><DishArt dish={dish} /></span>
                <span className="vis-dish-row__body">
                  <span className="vis-dish-row__name" lang="vi">{dish.nameVi}</span>
                  <span>{formatPrice(dish.price)}</span>
                  <FitBadge dish={dish} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="stall-know" className="vis">
        <h2 id="stall-know" className="vis-section-title">{tr('stall.goodToKnow')}</h2>
        <ul className="vis-facts vis-plain">
          {stall.cashOnly && <li><Banknote size={20} aria-hidden="true" /><span>{tr('stall.cashOnly')}</span></li>}
          {stall.extras.map((x) => <li key={x.en}><HandCoins size={20} aria-hidden="true" /><span>{x[lang]}</span></li>)}
          <li>
            <Camera size={20} aria-hidden="true" />
            <span>{tr(stall.allowOwnerPhotos ? 'stall.photos.ask' : 'stall.photos.no')}</span>
          </li>
        </ul>
      </section>

      <WhereSection stall={stall} />

      <div className="vis-actions">
        <Button variant="secondary" aria-pressed={saved} onClick={() => toggle(stall.id)}>
          {tr(saved ? 'stall.saved' : 'stall.save')}
        </Button>
        <Button variant="secondary" onClick={() => void share()}><Share2 size={20} aria-hidden="true" />{tr('stall.share')}</Button>
        <Button variant="secondary" onClick={() => setReporting(true)}><Flag size={20} aria-hidden="true" />{tr('stall.report')}</Button>
      </div>
      <p role="status" className="vis-hint">
        {feedback === 'copied' && tr('stall.linkCopied')}
        {feedback === 'failed' && tr('stall.shareFailed')}
      </p>
      <ReportSheet open={reporting} onClose={() => setReporting(false)} stallId={stall.id} />
    </main>
  );
}

/** What the route area shows: a street route (just fetched, or the one saved earlier) or the straight line. */
type Shown =
  | { kind: 'route'; route: WalkRoute; fresh: boolean }
  | { kind: 'line'; fromKind: RouteFrom; distanceM: number };

/** The phone's place, asked only now; null when refused, unavailable or too slow. */
function locate(): Promise<LatLng | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) { resolve(null); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { resolve({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { resolve(null); },
      { timeout: LOCATION_TIMEOUT_MS },
    );
  });
}

function WhereSection({ stall }: { stall: Stall }) {
  const online = useOnline();
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  // The stall comes from the snapshot, so the entrance is there too; the stall's own place is only a type-level fallback.
  const entrance = useCatalog((s) => s.snapshot?.entrance) ?? stall.geo;
  const saved = useRoutes((s) => s.byStall[stall.id]);
  const save = useRoutes((s) => s.save);
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState(false);
  const view: Shown | null = shown ?? (saved ? { kind: 'route', route: saved, fresh: false } : null);
  const { lat, lng } = stall.geo;

  const showRoute = async () => {
    if (!online && saved) { setShown({ kind: 'route', route: saved, fresh: false }); return; }
    setBusy(true);
    const start = routeStart(await locate(), stall.geo, entrance);
    let next: Shown = { kind: 'line', fromKind: start.kind, distanceM: distanceM(start.from, stall.geo) };
    if (online) {
      try {
        const route = await fetchWalkRoute(stall, start.from, start.kind);
        save(route);
        next = { kind: 'route', route, fresh: true };
      } catch {
        // The routing server is down, slow or answered nonsense: the straight line it is.
      }
    }
    setShown(next);
    setBusy(false);
  };

  const fromKind = view?.kind === 'route' ? view.route.fromKind : view?.fromKind;
  return (
    <section aria-labelledby="stall-where" className="vis">
      <h2 id="stall-where" className="vis-section-title">{tr('stall.where')}</h2>
      <p><MapPin size={20} aria-hidden="true" /> {stall.landmark[lang]}</p>
      <LazyStallMap stalls={[stall]} selectedId={stall.id} onSelect={noop}
        route={view?.kind === 'route' ? view.route.line : undefined} />
      {!online && <p className="vis-hint">{tr('map.offline')}</p>}
      <Button variant="secondary" disabled={busy} aria-busy={busy} onClick={() => { void showRoute(); }}>{tr('route.show')}</Button>
      <p className="vis-hint">{tr('route.privacy')}</p>
      <div role="status" className="vis">
        {view?.kind === 'route' && (
          <p>{tr('route.result', { d: formatDistanceIn(lang, view.route.distanceM), m: view.route.minutes })}</p>
        )}
        {view?.kind === 'line' && <p>{tr('route.fallback', { d: formatDistanceIn(lang, view.distanceM) })}</p>}
        {fromKind === 'entrance' && <p className="vis-hint">{tr('route.fromEntrance')}</p>}
        {view?.kind === 'route' && !view.fresh && (
          <p className="vis-hint">{tr('route.saved', { t: vnTime(new Date(view.route.fetchedAt)) })}</p>
        )}
      </div>
      {online && (
        <a data-variant="secondary" className="sb-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-input bg-card px-4 py-2 text-base font-bold text-foreground no-underline sun:border-2"
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`}>
          {tr('stall.maps')}
        </a>
      )}
    </section>
  );
}
