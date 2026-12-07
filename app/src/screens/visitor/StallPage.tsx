import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Banknote, Camera, Flag, HandCoins, Heart, MapPin, Navigation, Share2 } from 'lucide-react';
import { platePhoto } from '../../domain/catalog';
import { isConfirmed } from '../../domain/diet';
import { distanceM } from '../../domain/geo';
import type { LatLng } from '../../domain/geo';
import type { Stall } from '../../domain/types';
import { patternSentence } from '../../domain/status';
import { isConfirmationOld, vnTime } from '../../domain/time';
import { useT } from '../../i18n';
import { useDishesOfStall, useStall } from '../../state/catalog';
import { fetchWalkRoute, useRoutes } from '../../state/routes';
import type { WalkRoute } from '../../state/routes';
import { useSaved, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { BusyChart } from '../../ui/BusyChart';
import { Button } from '../../ui/Button';
import { DemoLine } from '../../ui/DemoLine';
import { DishArt } from '../../ui/DishArt';
import { formatDate, formatDistanceIn } from '../../ui/format';
import { LazyStallMap } from '../../ui/LazyStallMap';
import { MenuRow } from '../../ui/MenuRow';
import { Photo } from '../../ui/Photo';
import { NotOpenBanner } from '../../ui/NotOpenBanner';
import { ON_PHOTO_BTN, ScreenHeader } from '../../ui/ScreenHeader';
import { StaleLine } from '../../ui/StaleLine';
import { StallSummary } from '../../ui/StallSummary';
import NotFound from './NotFound';
import { ReportSheet } from './ReportSheet';
import { useShare } from './share';

const noop = () => undefined;
const LOCATION_TIMEOUT_MS = 8000;
const HINT = 'text-sm text-muted-foreground';
const H2 = 'mb-1 pt-6 text-xl leading-6 font-black tracking-tight';
/** A section the links at the top jump to; it stops clear of those links, which stay at the top of the screen. */
const SECTION = 'scroll-mt-14';

export default function StallPage() {
  const { stallId } = useParams();
  const stall = useStall(stallId ?? '');
  if (!stall || !stall.listed) return <NotFound />;
  return <StallDetail key={stall.id} stall={stall} />;
}

/**
 * What the route area shows. Every route and line starts where the visitor is now: a street route (just fetched,
 * or the one saved earlier from about the same place), the straight line, or, with no location, no route at all.
 */
type Shown =
  | { kind: 'route'; route: WalkRoute; fresh: boolean }
  | { kind: 'line'; distanceM: number }
  | { kind: 'noLocation' };

/** A saved route is shown offline only when it starts this close to where the visitor is now. */
const SAVED_START_NEAR_M = 150;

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

function StallDetail({ stall }: { stall: Stall }) {
  const tr = useT();
  const now = useNow();
  const lang = useSettings((s) => s.lang);
  const online = useOnline();
  const saved = useSaved((s) => s.ids.includes(stall.id));
  const toggle = useSaved((s) => s.toggle);
  const [reporting, setReporting] = useState(false);
  const { feedback, share } = useShare(stall.name);
  const dishes = useDishesOfStall(stall.id);
  const photo = platePhoto(stall, dishes);

  const savedRoute = useRoutes((s) => s.byStall[stall.id]);
  const saveRoute = useRoutes((s) => s.save);
  const [view, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState(false);

  const running = useRef(false);
  const showRoute = async () => {
    if (running.current) return; // the automatic route is already on its way: one request only
    running.current = true;
    setBusy(true);
    const here = await locate();
    let next: Shown;
    if (here === null) {
      // No location, no route: a route from anywhere else would be the wrong way to walk.
      next = { kind: 'noLocation' };
    } else {
      next = { kind: 'line', distanceM: distanceM(here, stall.geo) };
      const start = savedRoute?.line[0];
      if (online) {
        try {
          const route = await fetchWalkRoute(stall, here, 'here');
          saveRoute(route);
          next = { kind: 'route', route, fresh: true };
        } catch {
          // The routing server is down, slow or answered nonsense: the straight line it is.
        }
      } else if (savedRoute && start && distanceM(here, { lat: start[0], lng: start[1] }) <= SAVED_START_NEAR_M) {
        next = { kind: 'route', route: savedRoute, fresh: false };
      }
    }
    setShown(next);
    setBusy(false);
    running.current = false;
  };

  // When the visitor has already allowed location, draw the route on opening, once. This never asks:
  // "prompt", "denied", no Permissions API or an error all leave the button as the only way.
  // Offline it only locates: the saved route shows if it starts where the visitor is.
  const autoRoute = useEffectEvent(() => { void showRoute(); });
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        if (alive && status.state === 'granted') autoRoute();
      } catch {
        // No Permissions API, or it does not know "geolocation": do nothing by ourselves.
      }
    })();
    return () => { alive = false; };
  }, [stall.id]);

  // How far the stall is from the visitor: known from the walking route, which starts where they are.
  const walk = view?.kind === 'route' ? { distanceM: view.route.distanceM, minutes: view.route.minutes } : undefined;
  const { lat, lng } = stall.geo;

  return (
    <main className="pb-bottom">
      <div className="pop-swoosh relative h-72 overflow-hidden rounded-b-[2.5rem]" data-testid="stall-cover">
        <Photo photo={photo} alt={stall.name} size="large" credit fallback={<DishArt art={stall.art} />}
          className="plate absolute top-16 -right-12 size-68 border-8" creditClassName="right-1/2 bottom-4 translate-x-1/2 whitespace-nowrap" />
        <div className="absolute top-20 left-5 flex flex-col items-start gap-2">
          <span className="rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold text-ink-foreground">{tr('stall.number', { n: stall.number })}</span>
        </div>
        <ScreenHeader back overPhoto>
          <button type="button" className={ON_PHOTO_BTN} aria-pressed={saved}
            aria-label={tr(saved ? 'stall.saved' : 'stall.save')} onClick={() => toggle(stall.id)}>
            <Heart size={20} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className={ON_PHOTO_BTN} aria-label={tr('stall.share')} onClick={() => void share()}>
            <Share2 size={20} aria-hidden="true" />
          </button>
        </ScreenHeader>
      </div>
      <StallSummary stall={stall} walk={walk} />
      <NotOpenBanner stall={stall} />

      <div className="px-4">
        <div className="mt-3 flex flex-col gap-2">
          <StaleLine />
          <p role="status" className={`empty:hidden ${HINT}`}>
            {feedback === 'copied' && tr('stall.linkCopied')}
            {feedback === 'failed' && tr('stall.shareFailed')}
          </p>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <MapPin size={20} className="shrink-0 text-muted-foreground" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm">{stall.landmark[lang]}</p>
          {online && (
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-extrabold text-ink-foreground no-underline">
              <Navigation size={16} aria-hidden="true" />{tr('stall.directions')}
            </a>
          )}
        </div>
      </div>

      <nav aria-label={tr('stall.sections')}
        className="sticky top-0 z-20 mt-3 flex gap-5 border-b border-border bg-background px-4 sun:border-b-2">
        {([['stall-menu', 'stall.menu'], ['stall-know', 'stall.goodToKnow'], ['stall-map', 'explore.map']] as const).map(([id, key]) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center text-sm font-extrabold text-foreground no-underline">{tr(key)}</a>
        ))}
      </nav>

      <div className="px-4">
        <section id="stall-menu" aria-labelledby="stall-menu-title" className={SECTION}>
          <h2 id="stall-menu-title" className={H2}>{tr('stall.menu')}</h2>
          {dishes.map((dish) => <MenuRow key={dish.id} dish={dish} />)}
        </section>

        <section id="stall-know" aria-labelledby="stall-know-title" className={SECTION}>
          <h2 id="stall-know-title" className={H2}>{tr('stall.goodToKnow')}</h2>
          <div className="flex flex-col gap-3">
            <p>{patternSentence(lang, stall)}</p>
            <BusyChart stall={stall} />
            <ul className="flex flex-col gap-2">
              {stall.cashOnly && <li className="flex items-start gap-2"><Banknote size={20} className="shrink-0" aria-hidden="true" /><span>{tr('stall.cashOnly')}</span></li>}
              {stall.extras.map((x) => (
                <li key={x.en} className="flex items-start gap-2"><HandCoins size={20} className="shrink-0" aria-hidden="true" /><span>{x[lang]}</span></li>
              ))}
              <li className="flex items-start gap-2">
                <Camera size={20} className="shrink-0" aria-hidden="true" />
                <span>{tr(stall.allowOwnerPhotos ? 'stall.photos.ask' : 'stall.photos.no')}</span>
              </li>
            </ul>
            {isConfirmationOld(stall.dataConfirmedOn, now) && <p className={HINT}>{tr('stall.confirmedOld', { date: formatDate(lang, stall.dataConfirmedOn) })}</p>}
            {stall.demo && dishes.some((d) => !isConfirmed(d)) && <DemoLine />}
          </div>
        </section>

        <section id="stall-map" aria-labelledby="stall-map-title" className={SECTION}>
          <h2 id="stall-map-title" className={H2}>{tr('stall.where')}</h2>
          <div className="flex flex-col gap-3">
            <LazyStallMap stalls={[stall]} selectedId={stall.id} onSelect={noop}
              route={view?.kind === 'route' ? view.route.line : undefined}
              routeStartLabel={view?.kind === 'route' ? tr('route.start.here') : undefined} />
            {!online && <p className={HINT}>{tr('map.offline')}</p>}
            <Button variant="secondary" disabled={busy} aria-busy={busy} onClick={() => { void showRoute(); }}>{tr('route.show')}</Button>
            <p className={HINT}>{tr('route.privacy')}</p>
            <div role="status" className="flex flex-col gap-1 empty:hidden">
              {view?.kind === 'route' && (
                <p className="font-semibold">{tr('route.result', { d: formatDistanceIn(lang, view.route.distanceM), m: view.route.minutes })}</p>
              )}
              {view?.kind === 'line' && <p className="font-semibold">{tr('route.fallback', { d: formatDistanceIn(lang, view.distanceM) })}</p>}
              {view?.kind === 'noLocation' && <p className="font-semibold">{tr('route.needLocation')}</p>}
              {view?.kind === 'route' && !view.fresh && (
                <p className={HINT}>{tr('route.saved', { t: vnTime(new Date(view.route.fetchedAt)) })}</p>
              )}
            </div>
          </div>
        </section>

        <Button variant="link" className="mt-4" onClick={() => setReporting(true)}>
          <Flag size={18} aria-hidden="true" />{tr('stall.report')}
        </Button>
      </div>
      <ReportSheet open={reporting} onClose={() => setReporting(false)} stallId={stall.id} />
    </main>
  );
}
