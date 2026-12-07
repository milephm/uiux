import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Ban, Check, Leaf, Lock, Plus, ShieldAlert, Sprout, TriangleAlert, UtensilsCrossed, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { allergyWarnings, dietLine } from '../../domain/orderCard';
import { ALLERGY_OPTIONS, AVOID_OPTIONS, PRESETS, SUBSTANCES, inOrder } from '../../domain/substances';
import type { Profile, Substance } from '../../domain/types';
import { useT } from '../../i18n';
import { useProfile, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { FitPill } from '../../ui/FitBadge';
import { CheckPill } from '../../ui/RadioPill';
import { LanguageSwitch } from './LanguageSwitch';

type Preset = NonNullable<Profile['preset']>;
const PRESET_KEYS: Preset[] = ['vegetarian', 'vegan', 'no_pork'];
const toggled = (items: Substance[], s: Substance) =>
  items.includes(s) ? items.filter((x) => x !== s) : [...items, s];

/** A white panel that groups one question of the profile. */
function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`px-1 py-1 ${className}`}>{children}</div>;
}

function PanelTitle({ icon: Icon, children, count }: { icon: LucideIcon; children: ReactNode; count?: number }) {
  const tr = useT();
  return (
    <span className="mb-3 flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pop text-pop-foreground sun:bg-card" aria-hidden="true"><Icon size={18} /></span>
      <span className="flex-1 text-lg leading-6 font-extrabold tracking-tight">{children}</span>
      {count !== undefined && count > 0 && (
        <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold text-ink-foreground">{tr('welcome.selected', { n: count })}</span>
      )}
    </span>
  );
}

/** "+ Other": the visitor types something the list does not have. It is kept as written. */
function OtherInput({ legend, typed, onChange }: { legend: string; typed: string[]; onChange: (items: string[]) => void }) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const id = useId();
  const add = () => {
    const item = text.trim().slice(0, 40);
    if (item !== '' && !typed.some((t) => t.toLocaleLowerCase() === item.toLocaleLowerCase())) onChange([...typed, item]);
    setText('');
    setOpen(false);
  };
  return (
    <>
      {typed.map((t) => (
        <span key={t} className="outline-sun inline-flex min-h-11 items-center gap-1 rounded-full bg-ink py-1.5 pr-1 pl-4 text-sm leading-5 font-bold text-ink-foreground">
          <Check size={16} aria-hidden="true" />{t}
          <button type="button" aria-label={tr('welcome.other.remove', { item: t })} onClick={() => onChange(typed.filter((x) => x !== t))}
            className="grid size-9 place-items-center rounded-full hover:bg-white/15"><X size={16} aria-hidden="true" /></button>
        </span>
      ))}
      {open ? (
        <div className="flex w-full flex-col gap-2">
          <label htmlFor={id} className="text-sm font-bold">{tr('welcome.other.label', { list: legend })}</label>
          <div className="flex gap-2">
            <input id={id} autoFocus value={text} maxLength={40} placeholder={tr('welcome.other.placeholder')}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } if (e.key === 'Escape') { setText(''); setOpen(false); } }}
              className="outline-sun min-h-11 min-w-0 flex-1 rounded-full border-2 border-border bg-band px-4 text-base text-foreground" />
            <Button size="sm" onClick={add} disabled={text.trim() === ''}>{tr('welcome.other.save')}</Button>
          </div>
          <p className="text-xs leading-4 text-muted-foreground">{tr('welcome.other.hint')}</p>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)}
          className="outline-sun inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-dashed border-input px-4 text-sm font-bold text-foreground hover:bg-band">
          <Plus size={16} aria-hidden="true" />{tr('welcome.other')}
        </button>
      )}
    </>
  );
}

function Checklist({ legend, icon, options, checked, onToggle, typed, onTyped }: {
  legend: string; icon: LucideIcon; options: Substance[]; checked: Substance[]; onToggle: (s: Substance) => void;
  typed: string[]; onTyped: (items: string[]) => void;
}) {
  const lang = useSettings((s) => s.lang);
  const count = options.filter((s) => checked.includes(s)).length + typed.length;
  return (
    <Panel>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{legend}</legend>
        <PanelTitle icon={icon} count={count}><span aria-hidden="true">{legend}</span></PanelTitle>
        <div className="flex flex-wrap gap-2">
          {options.map((s) => (
            <CheckPill key={s} checked={checked.includes(s)} onChange={() => onToggle(s)}>{SUBSTANCES[s][lang]}</CheckPill>
          ))}
          <OtherInput legend={legend} typed={typed} onChange={onTyped} />
        </div>
      </fieldset>
    </Panel>
  );
}

/** What the order card will say, drawn like the card itself: black on white, framed, in Vietnamese. */
function Preview({ avoid, allergies, otherAvoid, otherAllergies }: {
  avoid: Substance[]; allergies: Substance[]; otherAvoid: string[]; otherAllergies: string[];
}) {
  const tr = useT();
  const warnings = allergyWarnings('cháu', allergies, otherAllergies);
  const diet = dietLine('cháu', avoid.filter((s) => !allergies.includes(s)), otherAvoid);
  const empty = warnings.length === 0 && diet === undefined;
  return (
    <section aria-labelledby="preview-title" className="flex flex-col gap-2">
      <h2 id="preview-title" className="text-lg leading-6 font-extrabold tracking-tight">{tr('welcome.preview')}</h2>
      <p className="text-sm text-muted-foreground">{tr('welcome.preview.caption')}</p>
      <div className="rotate-[-1deg] rounded-[1.5rem] border-[3px] border-paper-ink bg-paper p-4 text-paper-ink shadow-float">
        {empty && <p className="text-sm">{tr('welcome.preview.empty')}</p>}
        <div lang="vi" className="flex flex-col gap-2">
          {warnings.map((w) => (
            <div key={w.title} className="rounded-xl bg-primary p-3 text-primary-foreground">
              <p className="font-extrabold">{w.title}</p>
              <p>{w.body}</p>
            </div>
          ))}
          {diet !== undefined && <p className="text-lg leading-snug font-bold">{diet}</p>}
        </div>
      </div>
    </section>
  );
}

function Legend() {
  const tr = useT();
  return (
    <section aria-labelledby="legend-title">
      <h2 id="legend-title" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('welcome.legend')}</h2>
      <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
        {(['fits', 'ask_first', 'not_for_you'] as const).map((fit) => (
          <li key={fit} className="flex items-center gap-3 py-2.5 text-sm">
            <span className="w-28 shrink-0"><FitPill fit={fit} /></span>
            <span>{tr(`welcome.legend.${fit}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const PRESET_ICON: Record<Preset, LucideIcon> = { vegetarian: Leaf, vegan: Sprout, no_pork: Ban };
/** A dish that shows what each preset means; the icon stays for when photos are off. */
const PRESET_PHOTO: Record<Preset, string> = { vegetarian: '/photos/d13-com-rang-rau-cu-large.webp', vegan: '/photos/d22-che-do-den-large.webp', no_pork: '/photos/d16-chao-ga-large.webp' };
const HERO = '/photos/d04-bun-cha-large.webp';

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
  const [otherAvoid, setOtherAvoid] = useState<string[]>(saved.otherAvoid ?? []);
  const [otherAllergies, setOtherAllergies] = useState<string[]>(saved.otherAllergies ?? []);

  const pickPreset = (p: Preset) => {
    if (preset === p) {
      setPreset(undefined);
      setAvoid((a) => a.filter((s) => !PRESETS[p].includes(s)));
    } else {
      setPreset(p);
      setAvoid((a) => inOrder([...a, ...PRESETS[p]]));
    }
  };

  const finishOnboarding = () => {
    setOnboarded(true);
    navigate('/', { replace: true });
  };
  const leave = () => (key === 'default' ? navigate('/') : navigate(-1));
  const save = () => {
    setProfile({
      ...(preset !== undefined ? { preset } : {}),
      avoid: inOrder(avoid.filter((s) => !allergies.includes(s))),
      allergies: inOrder(allergies),
      ...(otherAvoid.length > 0 ? { otherAvoid } : {}),
      ...(otherAllergies.length > 0 ? { otherAllergies } : {}),
    });
    if (onboarded) leave();
    else finishOnboarding();
  };

  return (
    <main className="flex min-h-dvh flex-col pb-[var(--bottom-space)]">
      {/* The first thing a visitor sees: a dish, the promise, and what this screen is for. */}
      <header className="pop-swoosh relative flex min-h-[20rem] flex-col items-center overflow-hidden px-5 pt-5">
        <span className="relative z-10 inline-flex items-center gap-2 self-start text-lg font-black tracking-tight">
          <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground" aria-hidden="true"><UtensilsCrossed size={18} /></span>
          StreetBite
        </span>
        <img src={HERO} alt="" aria-hidden="true" className="plate relative z-10 mt-4 size-60 border-8 object-cover sun:hidden"
          onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <span aria-hidden="true" className="absolute top-24 right-6 z-20 rotate-[8deg] rounded-full bg-ink px-3.5 py-1.5 text-sm font-extrabold text-ink-foreground sun:hidden" lang="vi">Bún chả</span>
      </header>

      <div className="relative -mt-10 flex flex-1 flex-col gap-4 rounded-t-[2rem] bg-background px-4 pt-7 pb-6">
        <div className="flex flex-col gap-1.5 px-1 text-center">
          <p className="text-[0.8125rem] leading-5 font-bold text-primary">{tr('welcome.hero')}</p>
          <h1 className="text-[1.875rem] leading-[1.08] font-black tracking-tight">{tr('welcome.title')}</h1>
        </div>
        <p className="text-center text-[0.9375rem] leading-6 text-muted-foreground">{tr('welcome.intro')}</p>
        <LanguageSwitch legend={tr('welcome.language')} />
        <Panel>
          <section aria-labelledby="presets-title">
            <h2 id="presets-title" className="sr-only">{tr('welcome.presets')}</h2>
            <PanelTitle icon={Leaf}><span aria-hidden="true">{tr('welcome.presets')}</span></PanelTitle>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_KEYS.map((p) => {
                const Icon = PRESET_ICON[p];
                const on = preset === p;
                return (
                  <button key={p} type="button" aria-pressed={on} onClick={() => pickPreset(p)}
                    className="outline-sun relative flex min-h-22 flex-col items-center justify-center gap-2 rounded-[1.25rem] border-2 border-border bg-card px-2 py-3 text-center text-sm leading-tight font-extrabold text-foreground transition-colors aria-pressed:border-ink aria-pressed:bg-pop aria-pressed:text-pop-foreground">
                    <span className="relative grid size-16 place-items-center" aria-hidden="true">
                      <Icon size={24} />
                      <img src={PRESET_PHOTO[p]} alt="" className="plate absolute inset-0 size-16 border-[3px] object-cover sun:hidden"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    </span>
                    {tr(`welcome.preset.${p}`)}
                  </button>
                );
              })}
            </div>
          </section>
        </Panel>
        <Checklist legend={tr('welcome.avoid')} icon={Ban} options={AVOID_OPTIONS} checked={avoid}
          onToggle={(s) => setAvoid((a) => toggled(a, s))} typed={otherAvoid} onTyped={setOtherAvoid} />
        <Checklist legend={tr('welcome.allergies')} icon={TriangleAlert} options={ALLERGY_OPTIONS} checked={allergies}
          onToggle={(s) => setAllergies((a) => toggled(a, s))} typed={otherAllergies} onTyped={setOtherAllergies} />
        <Preview avoid={avoid} allergies={allergies} otherAvoid={otherAvoid} otherAllergies={otherAllergies} />
        <Legend />
        <p className="outline-sun flex gap-2.5 rounded-[1.25rem] bg-pop-tint p-3.5 text-sm">
          <ShieldAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{tr('welcome.disclaimer')}</span>
        </p>
      </div>

      {/* Pinned at the bottom, so saving never needs a scroll. */}
      <div data-pinned-bottom
        className="sticky bottom-[var(--bottom-space)] z-30 flex flex-col gap-1 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,var(--safe-bottom))] sun:border-t-2 sun:border-foreground">
        <Button size="lg" className="w-full" onClick={save}>{tr('welcome.save')}</Button>
        {onboarded && <Button variant="secondary" className="w-full" onClick={leave}>{tr('welcome.cancel')}</Button>}
        {!onboarded && <button type="button" className="min-h-11 cursor-pointer text-sm font-semibold text-muted-foreground underline underline-offset-4" onClick={finishOnboarding}>{tr('welcome.skip')}</button>}
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Lock size={12} aria-hidden="true" />{tr('welcome.privacy')}</p>
      </div>
    </main>
  );
}
