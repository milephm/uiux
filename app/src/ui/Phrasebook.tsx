import { useEffect } from 'react';
import { PHRASES, PHRASE_GROUPS } from '../data/phrases';
import { useT } from '../i18n';
import { keepSay } from '../lib/keepSay';
import { useSettings } from '../state/stores';
import { useOnline } from '../state/useOnline';
import { SayButton } from './SayButton';

const ALL_PHRASES = PHRASE_GROUPS.flatMap((g) => PHRASES[g].map((p) => p.vi));

/**
 * Short Vietnamese sentences for ordering, changing a dish, diet, paying and greeting: large to show to the vendor,
 * with a Listen button. Opening it while online keeps the recordings on the phone for the stall (FR-12, FR-14).
 */
export function Phrasebook({ headingLevel = 3 }: { headingLevel?: 3 | 4 }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const online = useOnline();
  useEffect(() => { if (online) void keepSay(ALL_PHRASES); }, [online]);
  const Heading = `h${String(headingLevel)}` as 'h3' | 'h4';

  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-base text-muted-foreground">{tr('phrases.intro')}</p>
      {PHRASE_GROUPS.map((g) => (
        <section key={g} aria-labelledby={`phrases-${g}`}>
          <Heading id={`phrases-${g}`} className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr(`phrases.${g}`)}</Heading>
          <ul className="m-0 flex list-none flex-col p-0">
            {PHRASES[g].map((p) => (
              <li key={p.vi} className="flex items-center justify-between gap-3 border-b border-border py-3 sun:border-b-2">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <strong {...(lang === 'en' ? { lang: 'vi' } : {})} className="text-xl leading-7 font-extrabold">{p.vi}</strong>
                  {lang === 'en' && <span className="text-sm text-muted-foreground">{p.en}</span>}
                </span>
                <SayButton text={p.vi} name={p.vi} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
