import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { syncOnce } from '../../state/sync';
import type { TextSize } from '../../state/stores';
import { useListedStalls } from '../../state/useFilters';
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

export default function SettingsPage() {
  const tr = useT();
  const offlineReady = useOfflineReady();
  const navigate = useNavigate();
  const { lang, textSize, sunMode, setTextSize, setSunMode } = useSettings();
  const stalls = useListedStalls();
  const dataDate = stalls.map((s) => s.dataConfirmedOn).sort().at(-1) ?? '';
  const [confirming, setConfirming] = useState(false);

  // Clears everything on this phone, the catalog included, then loads the catalog again.
  const reset = () => {
    resetAllStores();
    void syncOnce();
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
        <p>{tr(offlineReady ? 'settings.offlineLine' : 'settings.offlineNotReady', { n: stalls.length })}</p>
        <p className="vis-hint">{tr('settings.dataDate', { date: formatDate(lang, dataDate) })}</p>
      </section>

      <section aria-labelledby="about-title">
        <h2 id="about-title" className="vis-section-title">{tr('about.title')}</h2>
        <p className="vis-hint">{tr('about.data')}</p>
      </section>

      <section aria-labelledby="tools-title" className="vis-tools">
        <h2 id="tools-title" className="vis-section-title">{tr('settings.tools')}</h2>
        <ButtonLink to="/vendor" variant="secondary">{tr('settings.vendors')}</ButtonLink>
        <ButtonLink to="/admin" variant="secondary">{tr('settings.association')}</ButtonLink>
        <Button variant="danger-outline" onClick={() => setConfirming(true)}>{tr('settings.clear')}</Button>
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
