import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { syncOnce } from '../../state/sync';
import type { Appearance, TextSize } from '../../state/stores';
import { useFilters, useListedStalls } from '../../state/useFilters';
import { useOfflineReady } from '../../state/useOfflineReady';
import { useOutbox } from '../../state/outbox';
import { OutboxRow } from './OutboxRow';
import { RadioPill } from '../../ui/RadioPill';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { OfflineMap } from '../../ui/OfflineMap';
import { Sheet } from '../../ui/Sheet';
import { LanguageSwitch } from './LanguageSwitch';
import { ButtonLink } from '../../ui/ButtonLink';

const SIZES: TextSize[] = ['normal', 'large', 'larger'];
const APPEARANCES: Appearance[] = ['system', 'light', 'dark'];

export default function SettingsPage() {
  const tr = useT();
  const offlineReady = useOfflineReady();
  const navigate = useNavigate();
  const { lang, textSize, sunMode, appearance, demoLocation, setTextSize, setSunMode, setAppearance, setDemoLocation } = useSettings();
  const resetLocation = useFilters((s) => s.forgetLocation);
  const stalls = useListedStalls();
  const dataDate = stalls.map((s) => s.dataConfirmedOn).sort().at(-1) ?? '';
  const [confirming, setConfirming] = useState(false);
  const outbox = useOutbox((s) => s.items);

  // Clears everything on this phone, the catalog included, then loads the catalog again.
  const reset = () => {
    resetAllStores();
    void syncOnce();
    setConfirming(false);
    navigate('/welcome', { replace: true });
  };

  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      <ScreenHeader title={tr('settings.title')} back />
      <LanguageSwitch legend={tr('settings.language')} />
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-lg leading-6 font-extrabold tracking-tight">{tr('settings.textSize')}</legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((size) => (
            <RadioPill key={size} name="text-size" checked={textSize === size} onChange={() => setTextSize(size)}>
              {tr(`settings.text.${size}` as TKey)}
            </RadioPill>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-bold" id="sun-label">{tr('settings.sun')}</p>
          <p className="text-sm text-muted-foreground">{tr('settings.sun.hint')}</p>
        </div>
        <button type="button" role="switch" aria-checked={sunMode} aria-labelledby="sun-label"
          className="flex min-h-11 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-input bg-card px-1 aria-checked:justify-end aria-checked:border-ok-solid aria-checked:bg-ok-solid"
          onClick={() => setSunMode(!sunMode)}>
          <span className={`size-7 rounded-full ${sunMode ? 'bg-ok-solid-foreground' : 'bg-foreground'}`} aria-hidden="true" />
        </button>
      </div>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-lg leading-6 font-extrabold tracking-tight">{tr('settings.appearance')}</legend>
        <div className="flex flex-wrap gap-2">
          {APPEARANCES.map((a) => (
            <RadioPill key={a} name="appearance" checked={appearance === a} onChange={() => setAppearance(a)}>
              {tr(`settings.appearance.${a}` as TKey)}
            </RadioPill>
          ))}
        </div>
        {sunMode && <p className="mt-2 text-sm text-muted-foreground">{tr('settings.appearance.sun')}</p>}
      </fieldset>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-lg leading-6 font-extrabold tracking-tight">{tr('settings.location')}</p>
          <p className="font-bold" id="demo-location-label">{tr('settings.location.demo')}</p>
          <p className="text-sm text-muted-foreground">{tr('settings.location.demo.hint')}</p>
        </div>
        <button type="button" role="switch" aria-checked={demoLocation} aria-labelledby="demo-location-label"
          className="flex min-h-11 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-input bg-card px-1 aria-checked:justify-end aria-checked:border-ok-solid aria-checked:bg-ok-solid"
          onClick={() => { setDemoLocation(!demoLocation); resetLocation(); }}>
          <span className={`size-7 rounded-full ${demoLocation ? 'bg-ok-solid-foreground' : 'bg-foreground'}`} aria-hidden="true" />
        </button>
      </div>
      <ButtonLink to="/welcome/profile" variant="secondary">{tr('settings.profile')}</ButtonLink>

      {outbox.length > 0 && (
        <section aria-labelledby="outbox-title">
          <h2 id="outbox-title" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('outbox.title')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {outbox.map((item) => <li key={item.id}><OutboxRow item={item} /></li>)}
          </ul>
        </section>
      )}

      <section aria-labelledby="offline-title">
        <h2 id="offline-title" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('settings.offline')}</h2>
        <p>{tr(offlineReady ? 'settings.offlineLine' : 'settings.offlineNotReady', { n: stalls.length })}</p>
        <p className="text-sm text-muted-foreground">{tr('settings.dataDate', { date: formatDate(lang, dataDate) })}</p>
      </section>

      <OfflineMap />

      <section aria-labelledby="about-title">
        <h2 id="about-title" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('about.title')}</h2>
        <p className="text-sm text-muted-foreground">{tr('about.data')}</p>
      </section>

      <section aria-labelledby="tools-title" className="flex flex-col gap-3">
        <h2 id="tools-title" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('settings.tools')}</h2>
        <ButtonLink to="/vendor" variant="secondary">{tr('settings.vendors')}</ButtonLink>
        <ButtonLink to="/admin" variant="secondary">{tr('settings.association')}</ButtonLink>
        <Button variant="danger-outline" onClick={() => setConfirming(true)}>{tr('settings.clear')}</Button>
      </section>

      <Sheet open={confirming} onClose={() => setConfirming(false)} title={tr('settings.reset.title')}>
        <p>{tr('settings.reset.body')}</p>
        <div className="flex flex-col gap-2">
          <Button variant="danger-outline" onClick={reset}>{tr('settings.reset.confirm')}</Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>{tr('settings.reset.cancel')}</Button>
        </div>
      </Sheet>
    </main>
  );
}
