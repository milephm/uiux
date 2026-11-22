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
    <fieldset className="vis-group">
      <legend className="vis-group__legend">{legend}</legend>
      <div className="vis-options">
        {LANGS.map((l) => (
          <RadioPill key={l} name="lang" checked={lang === l} onChange={() => setLang(l)}>
            <span lang={l}>{tr(`lang.${l}`)}</span>
          </RadioPill>
        ))}
      </div>
    </fieldset>
  );
}
