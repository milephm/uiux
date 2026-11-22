import type { ReactElement } from 'react';
import { useT } from './i18n';
import Welcome from './screens/visitor/Welcome';
import Home from './screens/visitor/Home';
import Explore from './screens/visitor/Explore';
import SettingsPage from './screens/visitor/SettingsPage';
import StallPage from './screens/visitor/StallPage';
import DishPage from './screens/visitor/DishPage';
import SavedPage from './screens/visitor/SavedPage';
import OrderPage from './screens/visitor/OrderPage';
import VendorCardPage from './screens/visitor/VendorCardPage';
import DietCardPage from './screens/visitor/DietCardPage';
import TourPage from './screens/visitor/TourPage';
import TourRequestPage from './screens/visitor/TourRequestPage';
import GuidePage from './screens/visitor/GuidePage';
import VendorSim from './screens/sim/VendorSim';
import AdminStalls from './screens/admin/AdminStalls';
import AdminCorrections from './screens/admin/AdminCorrections';
import AdminBookings from './screens/admin/AdminBookings';
import NotFound from './screens/visitor/NotFound';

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
  '/stall/:stallId': <StallPage />,
  '/dish/:dishId': <DishPage />,
  '/saved': <SavedPage />,
  '/order': <OrderPage />,
  '/order/card': <VendorCardPage />,
  '/diet-card/:dishId': <DietCardPage />,
  '/tour': <TourPage />,
  '/tour/requests/:requestId': <TourRequestPage />,
  '/guide': <GuidePage />,
  '/sim/vendor': <VendorSim />,
  '/admin': <AdminStalls />,
  '/admin/corrections': <AdminCorrections />,
  '/admin/bookings': <AdminBookings />,
};

export const routes: AppRoute[] = [...paths.map((path) => ({
  path,
  element: screens[path] ?? <Placeholder name={path} />,
})), { path: '*', element: <NotFound /> }];

export const TAB_PATHS = ['/', '/explore', '/order', '/tour', '/saved'];
