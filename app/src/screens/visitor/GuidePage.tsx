import type { ReactNode } from 'react';
import { GUIDE } from '../../data/guide';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useSettings } from '../../state/stores';
import { ScreenHeader } from '../../ui/ScreenHeader';
import './visitor.css';

/** In English text, a quoted phrase is Vietnamese speech: mark it so screen readers pronounce it right. */
function withVi(text: string, lang: 'en' | 'vi'): ReactNode {
  if (lang === 'vi') return text;
  return text.split(/("[^"]+")/).map((part, i) => (
    part.startsWith('"') ? <span key={i} lang="vi">{part}</span> : part
  ));
}

const TIP_GROUPS: { heading: TKey; tips: TKey[] }[] = [
  { heading: 'guide.ordering', tips: ['guide.ordering.1', 'guide.ordering.2', 'guide.ordering.3'] },
  { heading: 'guide.eating', tips: ['guide.eating.1', 'guide.eating.2'] },
  { heading: 'guide.paying', tips: ['guide.paying.1', 'guide.paying.2', 'guide.paying.3'] },
];

export default function GuidePage() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);

  return (
    <main className="screen vis">
      <ScreenHeader title={tr('guide.title')} back />
      <section>
        <h2 id="guide-steps" className="vis-section-title">{tr('guide.atTheStall')}</h2>
        <ol aria-labelledby="guide-steps" className="vis-plain vis-list">
          {GUIDE.atTheStall.map((step, i) => (
            <li key={step.en} className="vis-step">
              <span className="vis-step__n" aria-hidden="true">{i + 1}</span>
              <span>{withVi(step[lang], lang)}</span>
            </li>
          ))}
        </ol>
      </section>
      {TIP_GROUPS.map((g) => (
        <section key={g.heading} aria-labelledby={g.heading}>
          <h2 id={g.heading} className="vis-section-title">{tr(g.heading)}</h2>
          <ul className="vis-tips">
            {g.tips.map((k) => <li key={k}>{withVi(tr(k), lang)}</li>)}
          </ul>
        </section>
      ))}
      <section aria-labelledby="guide-good-guest">
        <h2 id="guide-good-guest" className="vis-section-title">{tr('guide.goodGuest')}</h2>
        <ul className="vis-tips">
          {GUIDE.goodGuest.map((tip) => <li key={tip.en}>{withVi(tip[lang], lang)}</li>)}
        </ul>
      </section>
    </main>
  );
}
