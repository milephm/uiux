import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { bottomBarFor, normalizePath, routes } from './routes';
import BottomNav from './ui/BottomNav';
import { useSettings } from './state/stores';

export default function App() {
  const { pathname } = useLocation();
  const { lang, sunMode, textSize, onboarded } = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    if (sunMode) root.dataset.sun = 'true';
    else delete root.dataset.sun;
    if (textSize === 'normal') delete root.dataset.text;
    else root.dataset.text = textSize;
  }, [lang, sunMode, textSize]);
  // A new page starts at its top; Back and Forward keep the browser's restored position.
  const navType = useNavigationType();
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navType]);
  if (normalizePath(pathname) === '/' && !onboarded) return <Navigate to="/welcome" replace />;
  const bar = bottomBarFor(pathname, onboarded);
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
