import { ChevronRight, Info, Settings, WifiOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { rotateStalls } from '../../domain/catalog';
import { avoided, isProfileEmpty } from '../../domain/diet';
import { PRESETS, SUBSTANCES } from '../../domain/substances';
import type { Lang, Profile } from '../../domain/types';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useProfile, useSettings } from '../../state/stores';
import { useFilteredDishes, useFilteredStalls, useFilters, useListedStalls, useSortedForNow } from '../../state/useFilters';
import { useNow } from '../../state/useNow';
import { useOfflineReady } from '../../state/useOfflineReady';
import { vnMinutes } from '../../domain/time';
import { DishCard } from '../../ui/DishCard';
import { FilterChips } from '../../ui/FilterChips';
import { StallRow } from '../../ui/StallRow';
import { Button } from '../../ui/Button';
import { StaleLine } from '../../ui/StaleLine';
import './visitor.css';

function greetingKey(now: Date): TKey {
  const m = vnMinutes(now);
  if (m < 10 * 60 + 30) return 'home.greet.breakfast';
  if (m < 14 * 60) return 'home.greet.lunch';
  if (m < 17 * 60 + 30) return 'home.greet.snack';
  return 'home.greet.dinner';
}

/** "Vegetarian · No peanuts": the preset, then anything else avoided. */
function profileSummary(profile: Profile, lang: Lang, tr: ReturnType<typeof useT>): string {
  const parts: string[] = [];
  const covered = profile.preset ? PRESETS[profile.preset] : [];
  if (profile.preset) parts.push(tr(`welcome.preset.${profile.preset}` as TKey));
  for (const s of avoided(profile)) {
    if (!covered.includes(s)) parts.push(tr('home.profile.no', { item: SUBSTANCES[s][lang] }));
  }
  return parts.join(' · ');
}

export default function Home() {
  const tr = useT();
  const navigate = useNavigate();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  const clear = useFilters((s) => s.clear);
  const now = useNow();
  const offlineReady = useOfflineReady();
  const listed = useListedStalls();
  const filtered = useFilteredDishes();
  const dishes = useSortedForNow(filtered);
  const stalls = useFilteredStalls(rotateStalls(listed, now), filtered);

  return (
    <main className="screen vis">
      <header className="vis-head">
        <h1 className="vis-greeting">
          <span>{tr(greetingKey(now))}</span> <span>{tr('home.craving')}</span>
        </h1>
        <div className="vis-head__side">
          <Link to="/settings" className="vis-icon-link" aria-label={tr('settings.title')}>
            <Settings size={24} aria-hidden="true" />
          </Link>
          <Link to="/welcome" className="vis-profile-chip">
            {isProfileEmpty(profile) ? tr('home.profile.empty') : profileSummary(profile, lang, tr)}
          </Link>
        </div>
      </header>
      <p className={`vis-offline${offlineReady ? '' : ' vis-offline--pending'}`}>
        {offlineReady ? <WifiOff size={16} aria-hidden="true" /> : <Info size={16} aria-hidden="true" />}
        <span>{tr(offlineReady ? 'settings.offlineLine' : 'home.loaded', { n: listed.length })}</span>
      </p>
      <StaleLine />
      <input
        type="search" className="vis-search" readOnly
        aria-label={tr('home.search')} placeholder={tr('home.search')}
        onClick={() => navigate('/explore', { state: { focus: true } })}
        onKeyDown={(e) => { if (e.key === 'Enter') navigate('/explore', { state: { focus: true } }); }}
      />
      <FilterChips />

      <section aria-labelledby="home-right">
        <h2 id="home-right" className="vis-section-title">{tr('home.right')}</h2>
        {dishes.length > 0 ? (
          <>
            <div className="vis-cards">
              {dishes.map((d) => <DishCard key={d.id} dish={d} />)}
            </div>
            <p className="vis-hint">{tr('home.swipe')}</p>
          </>
        ) : (
          <div className="vis-empty">
            <p className="vis-empty__title">{tr('home.empty')}</p>
            <Button variant="secondary" onClick={clear}>{tr('filter.clear')}</Button>
          </div>
        )}
      </section>

      <section aria-labelledby="home-stalls">
        <h2 id="home-stalls" className="vis-section-title">{tr('home.stalls')}</h2>
        {stalls.length > 0 ? (
          <div className="vis-list">
            {stalls.map((s) => <StallRow key={s.id} stall={s} />)}
          </div>
        ) : (
          <p className="vis-empty__title">{tr('home.noStalls')}</p>
        )}
      </section>

      <div className="vis-promos">
        <Link to="/guide" className="vis-promo">{tr('home.guide')}<ChevronRight size={24} aria-hidden="true" /></Link>
        <Link to="/tour" className="vis-promo">{tr('home.tour')}<ChevronRight size={24} aria-hidden="true" /></Link>
      </div>
    </main>
  );
}
