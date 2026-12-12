import type { ReactElement } from 'react';
import Welcome from './screens/visitor/Welcome';
import ProfileStep from './screens/visitor/ProfileStep';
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
import GuideRedirect from './screens/visitor/GuideRedirect';
import VendorPage from './screens/vendor/VendorPage';
import { AdminGuard } from './screens/admin/AdminGuard';
import AdminLogin from './screens/admin/AdminLogin';
import AdminStalls from './screens/admin/AdminStalls';
import AdminOverview from './screens/admin/AdminOverview';
import AdminCorrections from './screens/admin/AdminCorrections';
import AdminBookings from './screens/admin/AdminBookings';
import AdminStallEdit from './screens/admin/AdminStallEdit';
import AdminDishEdit from './screens/admin/AdminDishEdit';
import AdminZalo from './screens/admin/AdminZalo';
import AdminTools from './screens/admin/AdminTools';
import AdminRegistrations from './screens/admin/AdminRegistrations';
import AdminTour from './screens/admin/AdminTour';
import AdminLog from './screens/admin/AdminLog';
import VendorRegister from './screens/vendor/VendorRegister';
import NotFound from './screens/visitor/NotFound';

export interface AppRoute {
  path: string;
  element: ReactElement;
}

// Every path of doc 03 §1 (V13 is a sheet, not a route).
const screens: Record<string, ReactElement> = {
  '/welcome': <Welcome />,
  '/welcome/profile': <ProfileStep />,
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
  '/guide': <GuideRedirect />, // a saved address: Home with the guide sheet (V11) open
  '/vendor': <VendorPage />,
  '/vendor/register': <VendorRegister />,
  '/admin/login': <AdminLogin />,
  // Every other back-office page needs an admin session.
  '/admin': <AdminGuard><AdminOverview /></AdminGuard>,
  '/admin/stalls': <AdminGuard><AdminStalls /></AdminGuard>,
  '/admin/corrections': <AdminGuard><AdminCorrections /></AdminGuard>,
  '/admin/bookings': <AdminGuard><AdminBookings /></AdminGuard>,
  '/admin/tour': <AdminGuard><AdminTour /></AdminGuard>,
  '/admin/registrations': <AdminGuard><AdminRegistrations /></AdminGuard>,
  '/admin/stalls/new': <AdminGuard><AdminStallEdit /></AdminGuard>,
  '/admin/stalls/:stallId': <AdminGuard><AdminStallEdit /></AdminGuard>,
  '/admin/dishes/new': <AdminGuard><AdminDishEdit /></AdminGuard>,
  '/admin/dishes/:dishId': <AdminGuard><AdminDishEdit /></AdminGuard>,
  '/admin/zalo': <AdminGuard><AdminZalo /></AdminGuard>,
  '/admin/tools': <AdminGuard><AdminTools /></AdminGuard>,
  '/admin/log': <AdminGuard><AdminLog /></AdminGuard>,
};

export const routes: AppRoute[] = [
  ...Object.entries(screens).map(([path, element]) => ({ path, element })),
  { path: '*', element: <NotFound /> },
];

export const TAB_PATHS = ['/', '/explore', '/order', '/tour', '/saved'];

/** React Router matches case-insensitively and ignores a trailing slash; so must every pathname test. */
export function normalizePath(pathname: string): string {
  return pathname.toLowerCase().replace(/\/+$/, '') || '/';
}

/**
 * Doc 03 §2: the bottom bar is on every visitor page except the two vendor cards, a dish page, first-launch
 * Safety Profile, the vendor page and the back office. `active` is the tab to mark, or null.
 */
export function bottomBarFor(rawPath: string, onboarded: boolean, cameFrom = '/explore'): { active: string | null } | null {
  const pathname = normalizePath(rawPath);
  const inArea = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  if (inArea('/order/card') || inArea('/diet-card') || inArea('/dish') || inArea('/vendor') || inArea('/admin')) return null;
  if (pathname === '/welcome' || pathname === '/welcome/profile') return onboarded ? { active: null } : null;
  if (TAB_PATHS.includes(pathname)) return { active: pathname };
  if (inArea('/stall')) return { active: cameFrom };
  if (inArea('/tour/requests')) return { active: '/tour' };
  return { active: null }; // settings and the Not-found page
}

/** The order bar floats above the bottom bar on the screens where the visitor is choosing: Home, Explore, a stall, Saved. */
export function showsOrderBar(rawPath: string): boolean {
  const pathname = normalizePath(rawPath);
  return ['/', '/explore', '/saved'].includes(pathname) || pathname.startsWith('/stall/');
}

/** The vendor page and the back office use the whole width; the visitor app is a phone-width column. */
export function isWideArea(rawPath: string): boolean {
  const pathname = normalizePath(rawPath);
  return ['/vendor', '/admin'].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}
