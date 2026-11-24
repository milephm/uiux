import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { bottomBarFor, normalizePath, routes } from './routes';

/** Tabs that list dishes and stalls: a dish or stall page opened from one keeps it marked. */
const LIST_TABS = ['/', '/explore', '/saved'];
import BottomNav from './ui/BottomNav';
import FirstLoad from './screens/visitor/FirstLoad';
import { useCatalog } from './state/catalog';
import { useSettings } from './state/stores';
import { useResolvedDark } from './state/useAppearance';

/** The vendor and back-office areas work without the catalog snapshot. */
const needsCatalog = (path: string) => !['/vendor', '/admin'].some((base) => path === base || path.startsWith(`${base}/`));

export default function App() {
  const { pathname } = useLocation();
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
  // A new page starts at its top; Back and Forward keep the browser's restored position.
  const navType = useNavigationType();
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navType]);
  const here = normalizePath(pathname);
  const [cameFrom, setCameFrom] = useState('/explore');
  if (LIST_TABS.includes(here) && here !== cameFrom) setCameFrom(here);
  if (here === '/' && !onboarded) return <Navigate to="/welcome" replace />;
  if (!hasCatalog && needsCatalog(here)) return <FirstLoad />;
  const bar = bottomBarFor(pathname, onboarded, cameFrom);
  return (
    <>
      <Routes>
        {routes.map((r) => (
          <Route key={r.path} path={r.path} element={r.element} />
        ))}
      </Routes>
      {bar && <BottomNav active={bar.active} />}
    </>
  );
}
