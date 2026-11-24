import type { ReactNode } from 'react';
import { GUIDE } from '../../data/guide';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useSettings } from '../../state/stores';
import { ScreenHeader } from '../../ui/ScreenHeader';

/** In English text, a quoted phrase is Vietnamese speech: mark it so screen readers pronounce it right. */
function withVi(text: string, lang: 'en' | 'vi'): ReactNode {
  if (lang === 'vi') return text;
  return text.split(/("[^"]+")/).map((part, i) => (
    part.startsWith('"') ? <span key={i} lang="vi">{part}</span> : part
  ));
}

const TIP_GROUPS: { heading: TKey; tips: TKey[] }[] = [
  { heading: 'guide.ordering', tips: ['guide.ordering.1', 'guide.ordering.2'] },
  { heading: 'guide.eating', tips: ['guide.eating.1'] },
  { heading: 'guide.paying', tips: ['guide.paying.1', 'guide.paying.2'] },
];

export default function GuidePage() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);

  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      <ScreenHeader title={tr('guide.title')} back />
      <section>
        <h2 id="guide-steps" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('guide.atTheStall')}</h2>
        <ol aria-labelledby="guide-steps" className="m-0 list-none p-0 flex flex-col gap-3">
          {GUIDE.atTheStall.map((step, i) => (
            <li key={step.en} className="outline-sun flex items-start gap-3 rounded-2xl bg-band p-3">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground font-extrabold text-background" aria-hidden="true">{i + 1}</span>
              <span>{withVi(step[lang], lang)}</span>
            </li>
          ))}
        </ol>
      </section>
      {TIP_GROUPS.map((g) => (
        <section key={g.heading} aria-labelledby={g.heading}>
          <h2 id={g.heading} className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr(g.heading)}</h2>
          <ul className="m-0 flex list-disc flex-col gap-2 pl-6">
            {g.tips.map((k) => <li key={k}>{withVi(tr(k), lang)}</li>)}
          </ul>
        </section>
      ))}
      <section aria-labelledby="guide-good-guest">
        <h2 id="guide-good-guest" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('guide.goodGuest')}</h2>
        <ul className="m-0 flex list-disc flex-col gap-2 pl-6">
          {GUIDE.goodGuest.map((tip) => <li key={tip.en}>{withVi(tip[lang], lang)}</li>)}
        </ul>
      </section>
    </main>
  );
}
