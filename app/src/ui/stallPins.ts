import { displayStatus, latestUpdate, statusLine } from '../domain/status';
import type { DisplayState } from '../domain/status';
import type { Stall } from '../domain/types';
import { t } from '../i18n';
import { useLatestUpdates } from '../state/catalog';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';

export interface StallPin { stall: Stall; state: DisplayState; label: string }

/** Each stall's status now and the words a pin says for it: "Stall 5: Cơm chay Chị Mai, Open now · …". */
export function useStallPins(stalls: Stall[]): StallPin[] {
  const lang = useSettings((s) => s.lang);
  const updates = useLatestUpdates();
  const now = useNow();
  return stalls.map((stall) => {
    const d = displayStatus(stall, latestUpdate(updates, stall.id), now);
    return { stall, state: d.state, label: t(lang, 'map.pin', { n: stall.number, name: stall.name, status: statusLine(lang, d) }) };
  });
}
