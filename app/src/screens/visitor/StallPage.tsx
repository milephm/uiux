import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Camera, Flag, HandCoins, MapPin, Share2 } from 'lucide-react';
import type { Stall } from '../../domain/types';
import { patternSentence } from '../../domain/status';
import { useT } from '../../i18n';
import { useDishesOfStall, useStall } from '../../state/catalog';
import { useSaved, useSettings } from '../../state/stores';
import { BusyChart } from '../../ui/BusyChart';
import { Button } from '../../ui/Button';
import { DishArt } from '../../ui/DishArt';
import { DistrictMap } from '../../ui/DistrictMap';
import { FitBadge } from '../../ui/FitBadge';
import { formatDate, formatPrice } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { StaleLine } from '../../ui/StaleLine';
import { StatusLine } from '../../ui/StatusLine';
import NotFound from './NotFound';
import { ReportSheet } from './ReportSheet';
import { useShare } from './share';
import { useOnline } from '../../state/useOnline';
import './visitor.css';

const noop = () => undefined;

export default function StallPage() {
  const { stallId } = useParams();
  const stall = useStall(stallId ?? '');
  if (!stall || !stall.listed) return <NotFound />;
  return <StallDetail stall={stall} />;
}

function StallDetail({ stall }: { stall: Stall }) {
  const online = useOnline();
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const saved = useSaved((s) => s.ids.includes(stall.id));
  const toggle = useSaved((s) => s.toggle);
  const [reporting, setReporting] = useState(false);
  const { feedback, share } = useShare(stall.name);
  const dishes = useDishesOfStall(stall.id);
  const { lat, lng } = stall.geo;

  return (
    <main className="screen vis">
      <ScreenHeader title={stall.name} titleLang="vi" back />
      <StaleLine />
      <p className="vis-intro">{tr('stall.line', { n: stall.number, kind: stall.kind[lang] })}</p>
      <StatusLine stall={stall} />
      <p>{patternSentence(lang, stall)}</p>
      <p className="vis-hint">{tr('stall.confirmedOn', { date: formatDate(lang, stall.dataConfirmedOn) })}</p>
      <BusyChart stall={stall} />

      <section aria-labelledby="stall-dishes" className="vis">
        <h2 id="stall-dishes" className="vis-section-title">{tr('stall.dishes')}</h2>
        <ul className="vis-list vis-plain">
          {dishes.map((dish) => (
            <li key={dish.id}>
              <Link to={`/dish/${dish.id}`} className="vis-dish-row">
                <span className="vis-dish-row__art"><DishArt dish={dish} /></span>
                <span className="vis-dish-row__body">
                  <span className="vis-dish-row__name" lang="vi">{dish.nameVi}</span>
                  <span>{formatPrice(dish.price)}</span>
                  <FitBadge dish={dish} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="stall-know" className="vis">
        <h2 id="stall-know" className="vis-section-title">{tr('stall.goodToKnow')}</h2>
        <ul className="vis-facts vis-plain">
          {stall.cashOnly && <li><Banknote size={20} aria-hidden="true" /><span>{tr('stall.cashOnly')}</span></li>}
          {stall.extras.map((x) => <li key={x.en}><HandCoins size={20} aria-hidden="true" /><span>{x[lang]}</span></li>)}
          <li>
            <Camera size={20} aria-hidden="true" />
            <span>{tr(stall.allowOwnerPhotos ? 'stall.photos.ask' : 'stall.photos.no')}</span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="stall-where" className="vis">
        <h2 id="stall-where" className="vis-section-title">{tr('stall.where')}</h2>
        <p><MapPin size={20} aria-hidden="true" /> {stall.landmark[lang]}</p>
        <DistrictMap stalls={[stall]} selectedId={stall.id} onSelect={noop} />
        {online && (
          <a className="btn btn--secondary btn--link"
            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`}>
            {tr('stall.maps')}
          </a>
        )}
      </section>

      <div className="vis-actions">
        <Button variant="secondary" aria-pressed={saved} onClick={() => toggle(stall.id)}>
          {tr(saved ? 'stall.saved' : 'stall.save')}
        </Button>
        <Button variant="secondary" onClick={() => void share()}><Share2 size={20} aria-hidden="true" />{tr('stall.share')}</Button>
        <Button variant="secondary" onClick={() => setReporting(true)}><Flag size={20} aria-hidden="true" />{tr('stall.report')}</Button>
      </div>
      <p role="status" className="vis-hint">
        {feedback === 'copied' && tr('stall.linkCopied')}
        {feedback === 'failed' && tr('stall.shareFailed')}
      </p>
      <ReportSheet open={reporting} onClose={() => setReporting(false)} stallId={stall.id} />
    </main>
  );
}
