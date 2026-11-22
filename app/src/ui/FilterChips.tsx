import { isProfileEmpty } from '../domain/diet';
import { useT } from '../i18n';
import { useProfile } from '../state/stores';
import { useFilters } from '../state/useFilters';
import { Chip } from './Chip';
import './ui.css';

export function FilterChips() {
  const tr = useT();
  const profile = useProfile((s) => s.profile);
  const { filters, toggle } = useFilters();
  return (
    <div className="filter-chips">
      <Chip pressed={filters.openNow} onToggle={() => toggle('openNow')}>{tr('filter.open')}</Chip>
      {!isProfileEmpty(profile) && (
        <Chip pressed={filters.fitsMe} onToggle={() => toggle('fitsMe')}>{tr('filter.fits')}</Chip>
      )}
      <Chip pressed={filters.under50} onToggle={() => toggle('under50')}>{tr('filter.under50')}</Chip>
    </div>
  );
}
