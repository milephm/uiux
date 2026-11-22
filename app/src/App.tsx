import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { TAB_PATHS, routes } from './routes';
import BottomNav from './ui/BottomNav';
import { useSettings } from './state/stores';

export default function App() {
  const { pathname } = useLocation();
  const { lang, sunMode, textSize } = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    if (sunMode) root.dataset.sun = 'true';
    else delete root.dataset.sun;
    if (textSize === 'normal') delete root.dataset.text;
    else root.dataset.text = textSize;
  }, [lang, sunMode, textSize]);
  const showNav = TAB_PATHS.includes(pathname);
  return (
    <>
      <Routes>
        {routes.map((r) => (
          <Route key={r.path} path={r.path} element={r.element} />
        ))}
      </Routes>
      {showNav && <BottomNav />}
    </>
  );
}
