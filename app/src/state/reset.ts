import {
  defaultProfile, defaultSettings, emptyOrder, useOrder, useProfile, useSaved, useService, useSettings,
} from './stores';
import { useFilters } from './useFilters';
import { useTourDraft } from './useTourDraft';

/** Puts every store back to its first-launch state. Lives apart from `stores` so that `useFilters` can import `stores`. */
export function resetAllStores(): void {
  useSettings.setState(defaultSettings);
  useProfile.setState({ profile: defaultProfile });
  useSaved.setState({ ids: [] });
  useOrder.setState(emptyOrder);
  useService.getState().reset();
  useFilters.getState().clear();
  useTourDraft.getState().clear();
}
