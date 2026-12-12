import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Banknote, Camera, Flag, HandCoins, Heart, Navigation, Share2 } from 'lucide-react';
import { platePhoto } from '../../domain/catalog';
import { distanceM } from '../../domain/geo';
import { typicalPrice } from '../../domain/stallFacts';
import type { LatLng } from '../../domain/geo';
import type { Stall } from '../../domain/types';
import { patternSentence } from '../../domain/status';
import { isConfirmationOld, vnTime } from '../../domain/time';
import { useT } from '../../i18n';
import { factsFromRecipe } from '../../domain/diet';
import { useDishesOfStall, useStall } from '../../state/catalog';
import { fetchWalkRoute, useRoutes } from '../../state/routes';
import type { WalkRoute } from '../../state/routes';
import { useSaved, useSettings } from '../../state/stores';
import { currentPosition } from '../../state/location';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { BusyChart } from '../../ui/BusyChart';
import { Button } from '../../ui/Button';
import { DemoLine } from '../../ui/DemoLine';
import { DishArt } from '../../ui/DishArt';
import { formatDate, formatDayMonth, formatDistanceIn, formatVnd } from '../../ui/format';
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

/** Where the route starts: the demo point or the phone's place (Settings); null when it cannot be had. */
const locate = (): Promise<LatLng | null> => currentPosition();

function StallDetail({ stall }: { stall: Stall }) {
  const tr = useT();
  const now = useNow();
  const lang = useSettings((s) => s.lang);
  const demoLocation = useSettings((s) => s.demoLocation);
  const online = useOnline();
  const saved = useSaved((s) => s.ids.includes(stall.id));
  const toggle = useSaved((s) => s.toggle);
  const [reporting, setReporting] = useState(false);
  const { feedback, share } = useShare(stall.name);
  const dishes = useDishesOfStall(stall.id);
  const photo = platePhoto(stall, dishes);
  const typical = typicalPrice(dishes);
  const newest = dishes.filter((d) => d.price.datePrecision === undefined).map((d) => d.price.confirmedOn).sort().at(-1);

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
        // The demo point needs no permission, so its route is drawn straight away.
        if (useSettings.getState().demoLocation) { if (alive) autoRoute(); return; }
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
          {stall.foundedYear !== undefined && (
            <span className="rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold text-ink-foreground">{tr('stall.since', { y: stall.foundedYear })}</span>
          )}
          {typical !== null && (
            <span className="rounded-full bg-card px-3 py-1.5 text-xs font-extrabold text-foreground">
              {tr(stall.cashOnly ? 'stall.pill.cash' : 'stall.pill.price', { p: formatVnd(typical) })}
            </span>
          )}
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
      <StallSummary stall={stall} walk={walk} onWrong={() => setReporting(true)} />
      <NotOpenBanner stall={stall} />

      <div className="px-4">
        <div className="mt-3 flex flex-col gap-2">
          <StaleLine />
          <p role="status" className={`empty:hidden ${HINT}`}>
            {feedback === 'copied' && tr('stall.linkCopied')}
            {feedback === 'failed' && tr('stall.shareFailed')}
          </p>
        </div>

      </div>

      <div className="px-4">
        <div className="mt-6"><BusyChart stall={stall} /></div>

        <section id="stall-menu" aria-labelledby="stall-menu-title" className={SECTION}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="stall-menu-title" className={H2}>{tr('stall.menu')}</h2>
            {newest !== undefined && <span className="text-[0.8125rem] font-semibold text-muted-foreground">{tr('stall.menu.checked', { d: formatDayMonth(lang, newest) })}</span>}
          </div>
          {dishes.map((dish) => <MenuRow key={dish.id} dish={dish} />)}
          <p className="mt-4 flex items-start gap-3 rounded-[1.25rem] bg-band p-4 text-sm leading-5">
            <Camera size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {stall.allowOwnerPhotos
                ? tr('stall.photos.ask')
                : tr('stall.filming', { who: stall.ownerName ?? tr('stall.filming.the') })}
            </span>
          </p>
        </section>

        <section id="stall-know" aria-labelledby="stall-know-title" className={SECTION}>
          <h2 id="stall-know-title" className={H2}>{tr('stall.goodToKnow')}</h2>
          <div className="flex flex-col gap-3">
            <p>{patternSentence(lang, stall)}</p>
            <ul className="flex flex-col gap-2">
              {stall.cashOnly && <li className="flex items-start gap-2"><Banknote size={20} className="shrink-0" aria-hidden="true" /><span>{tr('stall.cashOnly')}</span></li>}
              {stall.extras.map((x) => (
                <li key={x.en} className="flex items-start gap-2"><HandCoins size={20} className="shrink-0" aria-hidden="true" /><span>{x[lang]}</span></li>
              ))}
            </ul>
            {isConfirmationOld(stall.dataConfirmedOn, now) && <p className={HINT}>{tr('stall.confirmedOld', { date: formatDate(lang, stall.dataConfirmedOn) })}</p>}
            {/* Until the owner confirms every dish on /vendor, a demo place says its facts follow the usual recipe. */}
            {dishes.some((d) => factsFromRecipe(stall, d)) && <DemoLine />}
          </div>
        </section>

        <section id="stall-map" aria-labelledby="stall-map-title" className={SECTION}>
          <h2 id="stall-map-title" className={H2}>{tr('stall.where')}</h2>
          <div className="flex flex-col gap-3">
            <LazyStallMap stalls={[stall]} selectedId={stall.id} onSelect={noop}
              route={view?.kind === 'route' ? view.route.line : undefined}
              routeStartLabel={view?.kind === 'route' ? tr(demoLocation ? 'route.start.demo' : 'route.start.here') : undefined} />
            {/* The distance and minutes sit right under the map that draws them. */}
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
            {!online && <p className={HINT}>{tr('map.offline')}</p>}
            <Button variant="secondary" disabled={busy} aria-busy={busy} onClick={() => { void showRoute(); }}>
              {tr(view?.kind === 'route' || view?.kind === 'line' ? 'route.update' : 'route.show')}
            </Button>
            {online && (
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-sm font-extrabold text-ink-foreground no-underline">
                <Navigation size={16} aria-hidden="true" />{tr('stall.directions')}
              </a>
            )}
            <p className={HINT}>{tr(demoLocation ? 'route.demo' : 'route.privacy')}</p>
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
