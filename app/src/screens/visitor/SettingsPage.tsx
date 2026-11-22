import { useState } from 'react';
import { Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { STALLS } from '../../data/stalls';
import { vnDate, vnTime } from '../../domain/time';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { resetAllStores, useSettings } from '../../state/stores';
import type { TextSize } from '../../state/stores';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Sheet } from '../../ui/Sheet';
import { LanguageSwitch } from './LanguageSwitch';
import './visitor.css';

const SIZES: TextSize[] = ['normal', 'large', 'larger'];
const listed = STALLS.filter((s) => s.listed);
const dataDate = listed.map((s) => s.dataConfirmedOn).sort().at(-1) ?? '';

/** ISO instant to the 'YYYY-MM-DDTHH:mm' a datetime-local input wants, in Vietnam time. */
function toLocalInput(iso: string | null): string {
  if (iso === null) return '';
  const d = new Date(iso);
  return `${vnDate(d)}T${vnTime(d)}`;
}

export default function SettingsPage() {
  const tr = useT();
  const navigate = useNavigate();
  const { lang, textSize, sunMode, demoNow, setTextSize, setSunMode, setDemoNow } = useSettings();
  const [confirming, setConfirming] = useState(false);

  const onClock = (value: string) => {
    if (value === '') { setDemoNow(null); return; }
    const at = new Date(`${value}:00+07:00`);
    if (!Number.isNaN(at.getTime())) setDemoNow(at.toISOString());
  };
  const reset = () => {
    resetAllStores();
    setConfirming(false);
    navigate('/welcome', { replace: true });
  };

  return (
    <main className="screen vis">
      <ScreenHeader title={tr('settings.title')} back />
      <LanguageSwitch legend={tr('settings.language')} />
      <fieldset className="vis-group">
        <legend className="vis-group__legend">{tr('settings.textSize')}</legend>
        <div className="vis-options">
          {SIZES.map((size) => (
            <label key={size} className={`vis-option${textSize === size ? ' vis-option--on' : ''}`}>
              <input type="radio" name="text-size" className="sr-only" checked={textSize === size}
                onChange={() => setTextSize(size)} />
              {textSize === size && <Check size={16} aria-hidden="true" data-testid="selected-mark" />}
              {tr(`settings.text.${size}` as TKey)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="vis-row">
        <div>
          <p className="vis-row__label" id="sun-label">{tr('settings.sun')}</p>
          <p className="vis-hint">{tr('settings.sun.hint')}</p>
        </div>
        <button type="button" role="switch" aria-checked={sunMode} aria-labelledby="sun-label"
          className={`vis-switch${sunMode ? ' vis-switch--on' : ''}`} onClick={() => setSunMode(!sunMode)}>
          <span className="vis-switch__knob" aria-hidden="true" />
        </button>
      </div>
      <Link to="/welcome" className="btn btn--secondary vis-link">{tr('settings.profile')}</Link>

      <section aria-labelledby="offline-title">
        <h2 id="offline-title" className="vis-section-title">{tr('settings.offline')}</h2>
        <p>{tr('settings.offlineLine', { n: listed.length })}</p>
        <p className="vis-hint">{tr('settings.dataDate', { date: formatDate(lang, dataDate) })}</p>
      </section>

      <section aria-labelledby="tools-title" className="vis-tools">
        <h2 id="tools-title" className="vis-section-title">{tr('settings.tools')}</h2>
        <Link to="/sim/vendor" className="btn btn--secondary vis-link">{tr('settings.simulator')}</Link>
        <Link to="/admin" className="btn btn--secondary vis-link">{tr('settings.admin')}</Link>
        <label className="vis-clock">
          <span className="vis-row__label">{tr('settings.clock')}</span>
          <input type="datetime-local" value={toLocalInput(demoNow)} onChange={(e) => onClock(e.target.value)} />
        </label>
        <Button variant="secondary" disabled={demoNow === null} onClick={() => setDemoNow(null)}>
          {tr('settings.clock.real')}
        </Button>
        <Button variant="danger-outline" onClick={() => setConfirming(true)}>{tr('settings.reset')}</Button>
      </section>

      <Sheet open={confirming} onClose={() => setConfirming(false)} title={tr('settings.reset.title')}>
        <p>{tr('settings.reset.body')}</p>
        <div className="vis-actions">
          <Button variant="danger-outline" onClick={reset}>{tr('settings.reset.confirm')}</Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>{tr('settings.reset.cancel')}</Button>
        </div>
      </Sheet>
    </main>
  );
}
