import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { vnDate, vnTime } from '../../domain/time';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import type { TextSize } from '../../state/stores';
import { LISTED_STALLS } from '../../state/useFilters';
import { useOfflineReady } from '../../state/useOfflineReady';
import { RadioPill } from '../../ui/RadioPill';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Sheet } from '../../ui/Sheet';
import { LanguageSwitch } from './LanguageSwitch';
import { ButtonLink } from '../../ui/ButtonLink';
import './visitor.css';

const SIZES: TextSize[] = ['normal', 'large', 'larger'];
const dataDate = LISTED_STALLS.map((s) => s.dataConfirmedOn).sort().at(-1) ?? '';

/** ISO instant to the 'YYYY-MM-DDTHH:mm' a datetime-local input wants, in Vietnam time. */
function toLocalInput(iso: string | null): string {
  if (iso === null) return '';
  const d = new Date(iso);
  return `${vnDate(d)}T${vnTime(d)}`;
}

export default function SettingsPage() {
  const tr = useT();
  const offlineReady = useOfflineReady();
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
            <RadioPill key={size} name="text-size" checked={textSize === size} onChange={() => setTextSize(size)}>
              {tr(`settings.text.${size}` as TKey)}
            </RadioPill>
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
      <ButtonLink to="/welcome" variant="secondary">{tr('settings.profile')}</ButtonLink>

      <section aria-labelledby="offline-title">
        <h2 id="offline-title" className="vis-section-title">{tr('settings.offline')}</h2>
        <p>{tr(offlineReady ? 'settings.offlineLine' : 'settings.offlineNotReady', { n: LISTED_STALLS.length })}</p>
        <p className="vis-hint">{tr('settings.dataDate', { date: formatDate(lang, dataDate) })}</p>
      </section>

      <section aria-labelledby="tools-title" className="vis-tools">
        <h2 id="tools-title" className="vis-section-title">{tr('settings.tools')}</h2>
        <ButtonLink to="/sim/vendor" variant="secondary">{tr('settings.simulator')}</ButtonLink>
        <ButtonLink to="/admin" variant="secondary">{tr('settings.admin')}</ButtonLink>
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
