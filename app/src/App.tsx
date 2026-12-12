import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { bottomBarFor, isWideArea, normalizePath, routes, showsOrderBar } from './routes';

/** Tabs that list dishes and stalls: a dish or stall page opened from one keeps it marked. */
const LIST_TABS = ['/', '/explore', '/saved'];
import BottomNav, { BAR_HEIGHT } from './ui/BottomNav';
import { reportToFrame } from './ui/phoneModels';
import { ORDER_BAR_SPACE, OrderBar } from './ui/OrderBar';
import FirstLoad from './screens/visitor/FirstLoad';
import GuideSheet from './screens/visitor/GuideSheet';
import { BookingNotice } from './ui/BookingNotice';
import { useCatalog } from './state/catalog';
import { useOrder, useSettings } from './state/stores';
import { useResolvedDark } from './state/useAppearance';

/** The vendor and back-office areas work without the catalog snapshot. */
const needsCatalog = (path: string) => !['/vendor', '/admin'].some((base) => path === base || path.startsWith(`${base}/`));

export default function App() {
  const { pathname, search } = useLocation();
  const { lang, sunMode, textSize, onboarded } = useSettings();
  const hasCatalog = useCatalog((s) => s.snapshot !== null);
  const dark = useResolvedDark() && !sunMode;
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.classList.toggle('dark', dark);
    if (sunMode) root.dataset.sun = 'true';
    else delete root.dataset.sun;
    if (textSize === 'normal') delete root.dataset.text;
    else root.dataset.text = textSize;
    // The browser's own bars take the page's ground colour in the active mode.
    const ground = getComputedStyle(root).getPropertyValue('--background').trim();
    if (ground) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground);
  }, [lang, sunMode, textSize, dark]);
  // Inside the phone frame on a wide screen, the frame follows this page's address and colours.
  useEffect(() => {
    if (window.parent === window) return;
    const report = () => reportToFrame(`${pathname}${search}`);
    let queued = 0;
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(() => { queued = 0; report(); });
    };
    report();
    const settled = window.setTimeout(report, 300); // after the page's own transitions
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(settled);
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname, search, lang, sunMode, textSize, dark]);
  // A new page starts at its top; Back and Forward keep the browser's restored position.
  const navType = useNavigationType();
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navType]);
  const here = normalizePath(pathname);
  // What is pinned at the bottom of this page, so screens can keep their last content clear of it.
  const hasBar = bottomBarFor(pathname, onboarded) !== null;
  const hasOrderBar = useOrder((s) => s.count() > 0) && hasBar && showsOrderBar(pathname);
  useEffect(() => {
    const space = !hasBar ? '0px'
      : `calc(${BAR_HEIGHT} + var(--safe-bottom)${hasOrderBar ? ` + ${ORDER_BAR_SPACE}` : ''})`;
    document.documentElement.style.setProperty('--bottom-space', space);
  }, [hasBar, hasOrderBar]);
  const [cameFrom, setCameFrom] = useState('/explore');
  if (LIST_TABS.includes(here) && here !== cameFrom) setCameFrom(here);
  if (here === '/' && !onboarded) return <Navigate to="/welcome" replace />;
  if (!hasCatalog && needsCatalog(here)) return <FirstLoad />;
  const bar = bottomBarFor(pathname, onboarded, cameFrom);
  return (
    <>
      <div className={isWideArea(pathname) ? undefined : 'mx-auto max-w-[30rem]'}>
        <Routes>
          {routes.map((r) => (
            <Route key={r.path} path={r.path} element={r.element} />
          ))}
        </Routes>
      </div>
      {hasOrderBar && <OrderBar />}
      {bar && <BottomNav active={bar.active} />}
      <GuideSheet />
      {!here.startsWith('/admin') && !here.startsWith('/vendor') && <BookingNotice />}
    </>
  );
}
