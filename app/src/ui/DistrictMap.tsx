import { displayStatus, latestUpdate, statusLine } from '../domain/status';
import type { Stall } from '../domain/types';
import { useLatestUpdates } from '../state/catalog';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import { STATUS_LOOK } from './statusLook';
import './ui.css';

export function DistrictMap({ stalls, selectedId, onSelect }: {
  stalls: Stall[];
  selectedId?: string | undefined;
  onSelect: (stallId: string) => void;
}) {
  const lang = useSettings((s) => s.lang);
  const updates = useLatestUpdates();
  const now = useNow();
  return (
    <div className="map">
      <svg className="map__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <rect className="map__street" x="0" y="31" width="100" height="8" />
        <rect className="map__street" x="0" y="64" width="100" height="8" />
        <rect className="map__street" x="38" y="0" width="7" height="100" />
        <rect className="map__street" x="68" y="0" width="7" height="100" />
        <rect className="map__street map__street--thin" x="10" y="0" width="4" height="100" />
        <rect className="map__street map__street--thin" x="0" y="86" width="100" height="4" />
      </svg>
      {stalls.map((stall) => {
        const d = displayStatus(stall, latestUpdate(updates, stall.id), now);
        const { Icon, filled } = STATUS_LOOK[d.state];
        return (
          <button
            key={stall.id}
            type="button"
            className={`map__pin${d.state === 'open' ? ' map__pin--open' : ''}${stall.id === selectedId ? ' map__pin--on' : ''}`}
            style={{ left: `${stall.pos.x}%`, top: `${stall.pos.y}%` }}
            aria-label={`${stall.name}, ${statusLine(lang, d)}`}
            aria-pressed={stall.id === selectedId}
            onClick={() => onSelect(stall.id)}
          >
            <span aria-hidden="true">{stall.number}</span>
            <Icon size={14} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
