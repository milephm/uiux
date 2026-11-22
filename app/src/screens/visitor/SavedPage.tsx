import { Link } from 'react-router-dom';
import { stallById } from '../../data/stalls';
import type { Stall } from '../../domain/types';
import { useT } from '../../i18n';
import { useSaved } from '../../state/stores';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { StallRow } from '../../ui/StallRow';
import './visitor.css';

export default function SavedPage() {
  const tr = useT();
  const ids = useSaved((s) => s.ids);
  const toggle = useSaved((s) => s.toggle);
  const stalls = ids.map(stallById).filter((s): s is Stall => s !== undefined && s.listed);

  return (
    <main className="screen vis">
      <ScreenHeader title={tr('saved.title')} />
      {stalls.length === 0 ? (
        <div className="vis-empty">
          <p className="vis-empty__title">{tr('saved.empty')}</p>
          <Link to="/explore" className="btn btn--primary">{tr('saved.browse')}</Link>
        </div>
      ) : (
        <>
          <ul className="vis-list vis-plain">
            {stalls.map((stall) => (
              <li key={stall.id} className="vis-saved">
                <StallRow stall={stall} />
                <Button variant="secondary" aria-describedby={`saved-${stall.id}`} onClick={() => toggle(stall.id)}>
                  {tr('saved.remove')}
                </Button>
                <span id={`saved-${stall.id}`} className="vis-sr" lang="vi">{stall.name}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
