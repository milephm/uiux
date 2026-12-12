import type { ReactNode } from 'react';
import { GUIDE } from '../../data/guide';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useGuideSheet } from '../../state/guideSheet';
import { useSettings } from '../../state/stores';
import { Phrasebook } from '../../ui/Phrasebook';
import { Sheet } from '../../ui/Sheet';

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

const HEADING = 'mb-2 text-lg leading-6 font-extrabold tracking-tight';
const TIPS = 'm-0 flex list-disc flex-col gap-2 pl-6';

/** V11: how to eat at a stall, a sheet over whatever screen the visitor is on. Rendered once, in App. */
export default function GuideSheet() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const open = useGuideSheet((s) => s.open);
  const setOpen = useGuideSheet((s) => s.setOpen);

  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={tr('guide.title')}>
      <section>
        <h3 id="guide-steps" className={HEADING}>{tr('guide.atTheStall')}</h3>
        <ol aria-labelledby="guide-steps" className="m-0 flex list-none flex-col gap-3 p-0">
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
          <h3 id={g.heading} className={HEADING}>{tr(g.heading)}</h3>
          <ul className={TIPS}>
            {g.tips.map((k) => <li key={k}>{withVi(tr(k), lang)}</li>)}
          </ul>
        </section>
      ))}
      <section aria-labelledby="guide-good-guest">
        <h3 id="guide-good-guest" className={HEADING}>{tr('guide.goodGuest')}</h3>
        <ul className={TIPS}>
          {GUIDE.goodGuest.map((tip) => <li key={tip.en}>{withVi(tip[lang], lang)}</li>)}
        </ul>
      </section>
      <section aria-labelledby="guide-phrases">
        <h3 id="guide-phrases" className={HEADING}>{tr('phrases.title')}</h3>
        <Phrasebook headingLevel={4} />
      </section>
    </Sheet>
  );
}
