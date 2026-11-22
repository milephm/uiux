import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ALLERGY_OPTIONS, AVOID_OPTIONS, PRESETS, SUBSTANCES } from '../../domain/substances';
import type { Profile, Substance } from '../../domain/types';
import { useT } from '../../i18n';
import { useProfile, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { LanguageSwitch } from './LanguageSwitch';
import './visitor.css';

type Preset = NonNullable<Profile['preset']>;
const PRESET_KEYS: Preset[] = ['vegetarian', 'vegan', 'no_pork'];
const SUBSTANCE_ORDER = Object.keys(SUBSTANCES) as Substance[];
const inOrder = (items: Substance[]) => SUBSTANCE_ORDER.filter((s) => items.includes(s));
const upper = (s: string) => s.toLocaleUpperCase('vi');
const toggled = (items: Substance[], s: Substance) =>
  items.includes(s) ? items.filter((x) => x !== s) : [...items, s];

function Checklist({ legend, options, checked, onToggle }: {
  legend: string; options: Substance[]; checked: Substance[]; onToggle: (s: Substance) => void;
}) {
  const lang = useSettings((s) => s.lang);
  return (
    <fieldset className="vis-group">
      <legend className="vis-group__legend">{legend}</legend>
      <div className="vis-options">
        {options.map((s) => (
          <label key={s} className={`vis-option${checked.includes(s) ? ' vis-option--on' : ''}`}>
            <input type="checkbox" className="sr-only" checked={checked.includes(s)} onChange={() => onToggle(s)} />
            {checked.includes(s) && <Check size={16} aria-hidden="true" />}
            {SUBSTANCES[s][lang]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Preview({ avoid, allergies }: { avoid: Substance[]; allergies: Substance[] }) {
  const tr = useT();
  const blocked = inOrder(allergies);
  const diet = inOrder(avoid.filter((s) => !allergies.includes(s)));
  return (
    <section className="vis-preview" aria-labelledby="preview-title">
      <h2 id="preview-title" className="vis-section-title">{tr('welcome.preview')}</h2>
      {blocked.length === 0 && diet.length === 0 && <p className="vis-hint">{tr('welcome.preview.empty')}</p>}
      <div lang="vi">
        {blocked.map((s) => (
          <div key={s} className="vis-warning">
            <p className="vis-warning__title">{`CHÁU BỊ DỊ ỨNG ${upper(SUBSTANCES[s].vi)}`}</p>
            <p>{`Xin đừng cho ${SUBSTANCES[s].vi} vào món của cháu.`}</p>
          </div>
        ))}
        {diet.length > 0 && <p className="vis-diet">{`Cháu không ăn: ${diet.map((s) => SUBSTANCES[s].vi).join(', ')}.`}</p>}
      </div>
    </section>
  );
}

function Legend() {
  const tr = useT();
  return (
    <section aria-labelledby="legend-title">
      <h2 id="legend-title" className="vis-section-title">{tr('welcome.legend')}</h2>
      <ul className="vis-legend">
        <li>
          <span className="fit__pill fit__pill--fits"><Check size={16} aria-hidden="true" />{tr('fit.fits')}</span>
          <span>{tr('welcome.legend.fits')}</span>
        </li>
        <li>
          <span className="fit__pill fit__pill--ask_first"><span className="fit__disc" aria-hidden="true">?</span>{tr('fit.ask_first')}</span>
          <span>{tr('welcome.legend.ask_first')}</span>
        </li>
        <li>
          <span className="fit__pill fit__pill--not_for_you"><X size={16} aria-hidden="true" />{tr('fit.not_for_you')}</span>
          <span>{tr('welcome.legend.not_for_you')}</span>
        </li>
      </ul>
    </section>
  );
}

export default function Welcome() {
  const tr = useT();
  const navigate = useNavigate();
  const { key } = useLocation();
  const onboarded = useSettings((s) => s.onboarded);
  const setOnboarded = useSettings((s) => s.setOnboarded);
  const saved = useProfile((s) => s.profile);
  const setProfile = useProfile((s) => s.setProfile);
  const [preset, setPreset] = useState<Preset | undefined>(saved.preset);
  const [avoid, setAvoid] = useState<Substance[]>(saved.avoid);
  const [allergies, setAllergies] = useState<Substance[]>(saved.allergies);

  const pickPreset = (p: Preset) => {
    if (preset === p) {
      setPreset(undefined);
      setAvoid((a) => a.filter((s) => !PRESETS[p].includes(s)));
    } else {
      setPreset(p);
      setAvoid([...PRESETS[p]]);
    }
  };

  const finishOnboarding = () => {
    setOnboarded(true);
    navigate('/', { replace: true });
  };
  const save = () => {
    setProfile({
      ...(preset !== undefined ? { preset } : {}),
      avoid: inOrder(avoid.filter((s) => !allergies.includes(s))),
      allergies: inOrder(allergies),
    });
    if (onboarded) {
      if (key === 'default') navigate('/');
      else navigate(-1);
    }
    else finishOnboarding();
  };

  return (
    <main className="screen vis">
      <h1 className="vis-title">{tr('welcome.title')}</h1>
      <p className="vis-intro">{tr('welcome.intro')}</p>
      <LanguageSwitch legend={tr('welcome.language')} />
      <section className="vis-group" aria-labelledby="presets-title">
        <h2 id="presets-title" className="vis-group__legend">{tr('welcome.presets')}</h2>
        <div className="vis-options">
          {PRESET_KEYS.map((p) => (
            <Chip key={p} pressed={preset === p} onToggle={() => pickPreset(p)}>{tr(`welcome.preset.${p}`)}</Chip>
          ))}
        </div>
      </section>
      <Checklist legend={tr('welcome.avoid')} options={AVOID_OPTIONS} checked={avoid}
        onToggle={(s) => setAvoid((a) => toggled(a, s))} />
      <Checklist legend={tr('welcome.allergies')} options={ALLERGY_OPTIONS} checked={allergies}
        onToggle={(s) => setAllergies((a) => toggled(a, s))} />
      <Preview avoid={avoid} allergies={allergies} />
      <Legend />
      <p className="vis-disclaimer">{tr('welcome.disclaimer')}</p>
      <div className="vis-actions">
        <Button className="vis-full" onClick={save}>{tr('welcome.save')}</Button>
        {!onboarded && <button type="button" className="vis-quiet" onClick={finishOnboarding}>{tr('welcome.skip')}</button>}
      </div>
    </main>
  );
}
