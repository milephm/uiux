import { Circle, Clock, Moon, UtensilsCrossed } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { displayStatus, latestUpdate, statusLine } from '../domain/status';
import type { DisplayState } from '../domain/status';
import type { Stall } from '../domain/types';
import { useService, useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import './ui.css';

export const STATUS_LOOK: Record<DisplayState, { Icon: LucideIcon; tone: 'ok' | 'ink' | 'muted'; filled?: boolean }> = {
  open: { Icon: Circle, tone: 'ok', filled: true },
  usually_open: { Icon: Circle, tone: 'ink' },
  may_be_sold_out: { Icon: Clock, tone: 'muted' },
  sold_out: { Icon: UtensilsCrossed, tone: 'muted' },
  closed: { Icon: Moon, tone: 'muted' },
  usually_closed: { Icon: Moon, tone: 'ink' },
};

export function StatusLine({ stall }: { stall: Stall }) {
  const lang = useSettings((s) => s.lang);
  const updates = useService((s) => s.updates);
  const now = useNow();
  const d = displayStatus(stall, latestUpdate(updates, stall.id), now);
  const { Icon, tone, filled } = STATUS_LOOK[d.state];
  return (
    <span className={`status status--${tone}`}>
      <Icon size={16} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
      <span>{statusLine(lang, d)}</span>
    </span>
  );
}
