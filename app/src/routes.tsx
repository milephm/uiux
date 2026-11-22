import type { ReactElement } from 'react';
import { useT } from './i18n';
import Welcome from './screens/visitor/Welcome';
import Home from './screens/visitor/Home';
import Explore from './screens/visitor/Explore';
import SettingsPage from './screens/visitor/SettingsPage';

function Placeholder({ name }: { name: string }) {
  const tr = useT();
  return (
    <main className="screen">
      <h1>{tr('placeholder.title', { name })}</h1>
    </main>
  );
}

export interface AppRoute {
  path: string;
  element: ReactElement;
}

// Every path of doc 03 §1 (V13 is a sheet, not a route).
const paths = [
  '/welcome',
  '/',
  '/explore',
  '/stall/:stallId',
  '/dish/:dishId',
  '/order',
  '/order/card',
  '/diet-card/:dishId',
  '/tour',
  '/tour/requests/:requestId',
  '/saved',
  '/guide',
  '/settings',
  '/sim/vendor',
  '/admin',
  '/admin/corrections',
  '/admin/bookings',
];

const screens: Record<string, ReactElement> = {
  '/welcome': <Welcome />,
  '/': <Home />,
  '/explore': <Explore />,
  '/settings': <SettingsPage />,
};

export const routes: AppRoute[] = paths.map((path) => ({
  path,
  element: screens[path] ?? <Placeholder name={path} />,
}));

export const TAB_PATHS = ['/', '/explore', '/order', '/tour', '/saved'];
