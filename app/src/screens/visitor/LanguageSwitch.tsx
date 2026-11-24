import { RadioPill } from '../../ui/RadioPill';
import { useSettings } from '../../state/stores';
import { useT } from '../../i18n';
import type { Lang } from '../../i18n';

const LANGS: Lang[] = ['en', 'vi'];

export function LanguageSwitch({ legend }: { legend: string }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 p-0 text-lg leading-6 font-extrabold tracking-tight">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <RadioPill key={l} name="lang" checked={lang === l} onChange={() => setLang(l)}>
            <span lang={l}>{tr(`lang.${l}`)}</span>
          </RadioPill>
        ))}
      </div>
    </fieldset>
  );
}
