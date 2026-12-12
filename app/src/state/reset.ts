import {
  defaultProfile, defaultSettings, emptyOrder, useMyBookings, useOrder, useProfile, useSaved, useSettings,
} from './stores';
import { useAdmin } from './admin';
import { useBookingTold } from './bookingNotices';
import { useBookingCache } from './bookingSync';
import { useCatalog } from './catalog';
import { useGuideSheet } from './guideSheet';
import { useOutbox } from './outbox';
import { useRoutes } from './routes';
import { useFilters } from './useFilters';
import { useTourDraft } from './useTourDraft';

/** Puts every store back to its first-launch state, the catalog included. Lives apart from `stores` so that `useFilters` can import `stores`. */
export function resetAllStores(): void {
  useSettings.setState(defaultSettings);
  useProfile.setState({ profile: defaultProfile });
  useSaved.setState({ ids: [] });
  useOrder.setState(emptyOrder);
  useMyBookings.setState({ ids: [] });
  useBookingCache.setState({ byId: {}, gone: {} });
  useBookingTold.getState().reset();
  useAdmin.setState(useAdmin.getInitialState());
  useFilters.getState().reset();
  useTourDraft.getState().clear();
  useCatalog.getState().clear();
  useRoutes.setState({ byStall: {} });
  useGuideSheet.getState().setOpen(false);
  useOutbox.setState({ items: [] });
}
