import { ArrowRight, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../../i18n';
import type { Lang } from '../../i18n';
import { useMemo, useState } from 'react';
import { useDishes } from '../../state/catalog';
import { useListedStalls } from '../../state/useFilters';
import { useSettings } from '../../state/stores';
import { formatVnd } from '../../ui/format';

/** A photo this wide is sharp on a plate 16 rem across, on any phone. */
const MIN_HERO_WIDTH = 640;
const LANGS: Lang[] = ['en', 'vi'];

/** The first screen: the promise, in a language the visitor picks, and two ways on. */
export default function Welcome() {
  const tr = useT();
  const navigate = useNavigate();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  const setOnboarded = useSettings((s) => s.setOnboarded);
  const stalls = useListedStalls();
  const dishes = useDishes();
  // A different dish on each visit: it is picked once, when the screen opens, from the dishes with a sharp photo.
  const [roll] = useState(() => Math.random());
  const dish = useMemo(() => {
    const pool = dishes.filter((d) => d.photo !== undefined && (d.photo.width ?? 0) >= MIN_HERO_WIDTH && d.photo.kind !== 'logo');
    return pool[Math.floor(roll * pool.length)];
  }, [dishes, roll]);

  const skip = () => {
    setOnboarded(true);
    navigate('/', { replace: true });
  };

  return (
    <main className="flex min-h-dvh flex-col bg-pop">
      <header className="pop-swoosh relative flex min-h-[26rem] flex-1 flex-col items-center overflow-hidden px-5 pt-5">
        <div className="relative z-10 flex w-full items-center justify-between">
          <span className="inline-flex items-center gap-2 text-lg font-black tracking-tight">
            <span className="grid size-9 place-items-center rounded-full bg-chili text-chili-foreground" aria-hidden="true"><UtensilsCrossed size={18} /></span>
            StreetBite
          </span>
          <div role="group" aria-label={tr('welcome.language')} className="flex rounded-full bg-card p-1 shadow-float">
            {LANGS.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}
                className="outline-sun min-h-11 min-w-12 cursor-pointer rounded-full px-3 text-sm font-extrabold text-foreground aria-pressed:bg-ink aria-pressed:text-ink-foreground">
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="relative z-10 mt-8 flex flex-1 items-center justify-center">
          {dish?.photo !== undefined && (
            <img key={dish.id} src={dish.photo.src} alt="" aria-hidden="true" className="plate size-64 border-8 object-cover sun:hidden"
              onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          )}
          <span aria-hidden="true" className="absolute top-2 -left-3 z-20 -rotate-[8deg] rounded-full bg-chili px-3.5 py-1.5 text-sm font-extrabold text-chili-foreground sun:hidden">
            {dish?.nameVi ?? 'Bún chả'}
          </span>
          {dish !== undefined && (
            <span aria-hidden="true" className="absolute right-[-1.5rem] bottom-6 z-20 rotate-[8deg] rounded-full bg-ink px-3.5 py-1.5 text-sm font-extrabold text-ink-foreground sun:hidden">
              {tr('welcome.from', { price: formatVnd(dish.price.min) })}
            </span>
          )}
        </div>
      </header>

      <section className="relative -mt-10 flex flex-col gap-3 rounded-t-[2rem] bg-background px-6 pt-8 pb-[max(1.5rem,var(--safe-bottom))]">
        <p className="text-[0.8125rem] leading-5 font-bold text-primary">
          {stalls.length > 0 ? tr('welcome.stalls', { n: stalls.length }) : tr('welcome.stalls.none')}
        </p>
        <h1 className="text-[2.5rem] leading-[0.98] font-black tracking-tight">{tr('welcome.headline')}</h1>
        <p className="text-base leading-6 text-muted-foreground">{tr('welcome.sub')}</p>
        <div className="mt-3 flex items-center justify-between gap-4">
          <button type="button" onClick={skip}
            className="outline-sun min-h-11 cursor-pointer text-base font-bold text-muted-foreground underline underline-offset-4">
            {tr('welcome.skip')}
          </button>
          <button type="button" onClick={() => navigate('/welcome/profile')}
            className="outline-sun inline-flex min-h-14 cursor-pointer items-center gap-4 rounded-full bg-chili py-1.5 pr-1.5 pl-7 text-lg font-extrabold text-chili-foreground shadow-float">
            {tr('welcome.start')}
            <span className="grid size-11 place-items-center rounded-full bg-card text-primary" aria-hidden="true"><ArrowRight size={22} /></span>
          </button>
        </div>
      </section>
    </main>
  );
}
