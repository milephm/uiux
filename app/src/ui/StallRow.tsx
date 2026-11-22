import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DISHES } from '../data/dishes';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useSettings } from '../state/stores';
import { DishArt } from './DishArt';
import { StatusLine } from './StatusLine';
import './ui.css';

export function StallRow({ stall }: { stall: Stall }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const dish = DISHES.find((d) => d.stallId === stall.id);
  return (
    <Link to={`/stall/${stall.id}`} className="stall-row">
      <div className="stall-row__art">{dish && <DishArt dish={dish} />}</div>
      <div className="stall-row__body">
        <span className="stall-row__name" lang="vi">{stall.name}</span>
        <span className="stall-row__meta">{tr('stall.line', { n: stall.number, kind: stall.kind[lang] })}</span>
        <StatusLine stall={stall} />
      </div>
      <ChevronRight size={24} aria-hidden="true" />
    </Link>
  );
}
