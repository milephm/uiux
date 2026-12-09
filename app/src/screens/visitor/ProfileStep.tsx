import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, Ban, Check, Leaf, Plus, Sprout, UtensilsCrossed, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { addressTerms, allergyWarnings, dietLine } from '../../domain/orderCard';
import { ALLERGY_OPTIONS, AVOID_OPTIONS, PRESETS, SUBSTANCES, inOrder } from '../../domain/substances';
import type { Profile, Substance } from '../../domain/types';
import { useT } from '../../i18n';
import { useProfile, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CheckPill } from '../../ui/RadioPill';

type Preset = NonNullable<Profile['preset']>;
/** The tiles under "I eat"; "Everything" is no preset. A saved `no_pork` profile still loads. */
const PRESET_KEYS: Preset[] = ['vegetarian', 'vegan'];
const toggled = (items: Substance[], s: Substance) =>
  items.includes(s) ? items.filter((x) => x !== s) : [...items, s];

/** A white panel that groups one question of the profile. */
function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`px-1 py-1 ${className}`}>{children}</div>;
}

function PanelTitle({ children }: { children: ReactNode }) {
  return <span className="mb-3 block text-lg leading-6 font-extrabold tracking-tight">{children}</span>;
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

function Checklist({ legend, options, checked, onToggle, typed, onTyped }: {
  legend: string; options: Substance[]; checked: Substance[]; onToggle: (s: Substance) => void;
  typed: string[]; onTyped: (items: string[]) => void;
}) {
  const lang = useSettings((s) => s.lang);
  return (
    <Panel>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{legend}</legend>
        <PanelTitle><span aria-hidden="true">{legend}</span></PanelTitle>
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
  const address = useSettings((s) => s.address);
  // The preview speaks to a stall it does not know yet: "cháu" unless the visitor picked another way.
  const self = address === 'auto' ? 'cháu' : addressTerms('anh/chị', address).self;
  const warnings = allergyWarnings(self, allergies, otherAllergies);
  const diet = dietLine(self, avoid.filter((s) => !allergies.includes(s)), otherAvoid);
  const empty = warnings.length === 0 && diet === undefined;
  return (
    <section aria-labelledby="preview-title" className="flex flex-col gap-3">
      <h2 id="preview-title" className="text-lg leading-6 font-extrabold tracking-tight">{tr('profile.card')}</h2>
      <div className="rounded-[1.5rem] border-[3px] border-paper-ink bg-paper p-4 text-paper-ink">
        {empty && <p className="text-sm">{tr('welcome.preview.empty')}</p>}
        <div lang="vi" className="flex flex-col gap-3">
          {warnings.map((w) => (
            <div key={w.title} className="rounded-2xl bg-primary px-4 py-3 text-primary-foreground">
              <p className="text-lg leading-6 font-extrabold">{w.title}</p>
              <p className="text-sm">{w.body}</p>
            </div>
          ))}
          {diet !== undefined && <p className="text-xl leading-snug font-extrabold">{diet}</p>}
        </div>
      </div>
    </section>
  );
}

const PRESET_ICON: Record<Preset, LucideIcon> = { vegetarian: Leaf, vegan: Sprout, no_pork: Ban };
/** A dish that shows what each preset means; the icon stays for when photos are off. */
const PRESET_PHOTO: Record<Preset, string> = { vegetarian: '/photos/d13-com-rang-rau-cu-large.webp', vegan: '/photos/d22-che-do-den-large.webp', no_pork: '/photos/d16-chao-ga-large.webp' };
const EVERYTHING_PHOTO = '/photos/d04-bun-cha-large.webp';

export default function ProfileStep() {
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

  const tile = 'outline-sun relative flex min-h-22 flex-col items-center justify-center gap-2 rounded-[1.25rem] border-2 border-border bg-card px-2 py-3 text-center text-sm font-bold aria-pressed:border-ink aria-pressed:bg-pop aria-pressed:text-pop-foreground';

  return (
    <main className="flex min-h-dvh flex-col pb-[var(--bottom-space)]">
      <header className="pop-swoosh relative flex flex-col gap-3 px-5 pt-5 pb-14">
        <div className="relative z-10 flex items-center justify-between">
          <button type="button" aria-label={onboarded ? tr('welcome.cancel') : tr('welcome.back')}
            onClick={() => (onboarded ? leave() : navigate('/welcome'))}
            className="outline-sun grid size-12 cursor-pointer place-items-center rounded-full bg-card text-foreground shadow-float">
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <span className="text-sm font-extrabold">{tr('profile.step')}</span>
        </div>
        <h1 className="relative z-10 mt-2 max-w-[11ch] text-[2.5rem] leading-[0.98] font-black tracking-tight">{tr('profile.title')}</h1>
        <p className="relative z-10 max-w-[19rem] text-base leading-6">{tr('profile.sub')}</p>
      </header>

      <div className="relative -mt-8 flex flex-1 flex-col gap-6 rounded-t-[2rem] bg-background px-4 pt-6 pb-6">
        <Panel>
          <section aria-labelledby="presets-title">
            <h2 id="presets-title" className="sr-only">{tr('profile.eat')}</h2>
            <PanelTitle><span aria-hidden="true">{tr('profile.eat')}</span></PanelTitle>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_KEYS.map((p) => {
                const Icon = PRESET_ICON[p];
                return (
                  <button key={p} type="button" aria-pressed={preset === p} onClick={() => pickPreset(p)} className={tile}>
                    <span className="relative grid size-16 place-items-center" aria-hidden="true">
                      <Icon size={24} />
                      <img src={PRESET_PHOTO[p]} alt="" className="plate absolute inset-0 size-16 border-[3px] object-cover sun:hidden"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    </span>
                    {tr(`welcome.preset.${p}`)}
                  </button>
                );
              })}
              <button type="button" aria-pressed={preset === undefined}
                onClick={() => { if (preset !== undefined) pickPreset(preset); }} className={tile}>
                <span className="relative grid size-16 place-items-center" aria-hidden="true">
                  <UtensilsCrossed size={24} />
                  <img src={EVERYTHING_PHOTO} alt="" className="plate absolute inset-0 size-16 border-[3px] object-cover sun:hidden"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </span>
                {tr('profile.everything')}
              </button>
            </div>
          </section>
        </Panel>
        <Checklist legend={tr('welcome.avoid')} options={AVOID_OPTIONS} checked={avoid}
          onToggle={(s) => setAvoid((a) => toggled(a, s))} typed={otherAvoid} onTyped={setOtherAvoid} />
        <Checklist legend={tr('welcome.allergies')} options={ALLERGY_OPTIONS} checked={allergies}
          onToggle={(s) => setAllergies((a) => toggled(a, s))} typed={otherAllergies} onTyped={setOtherAllergies} />
        <Preview avoid={avoid} allergies={allergies} otherAvoid={otherAvoid} otherAllergies={otherAllergies} />
        <p className="text-xs leading-5 text-muted-foreground">{tr('profile.small')}</p>
      </div>

      {/* Pinned at the bottom, so saving never needs a scroll. */}
      <div data-pinned-bottom
        className="sticky bottom-[var(--bottom-space)] z-30 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,var(--safe-bottom))] sun:border-t-2">
        <Button size="lg" className="w-full" onClick={save}>{tr('profile.save')}</Button>
      </div>
    </main>
  );
}
