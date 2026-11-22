import { Route, Routes, useLocation } from 'react-router-dom';
import { TAB_PATHS, routes } from './routes';
import BottomNav from './ui/BottomNav';

export default function App() {
  const { pathname } = useLocation();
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
