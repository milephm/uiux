import { Circle, Clock, Hourglass, Moon, UtensilsCrossed } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DisplayState } from '../domain/status';

export const STATUS_LOOK: Record<DisplayState, { Icon: LucideIcon; tone: 'ok' | 'ink' | 'muted'; filled?: boolean }> = {
  open: { Icon: Circle, tone: 'ok', filled: true },
  usually_open: { Icon: Circle, tone: 'ink' },
  few_left: { Icon: Hourglass, tone: 'muted' },
  may_be_sold_out: { Icon: Clock, tone: 'muted' },
  sold_out: { Icon: UtensilsCrossed, tone: 'muted' },
  closed: { Icon: Moon, tone: 'muted' },
  usually_closed: { Icon: Moon, tone: 'ink' },
};
