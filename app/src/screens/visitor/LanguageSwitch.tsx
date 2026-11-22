import { Check } from 'lucide-react';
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
          <label key={l} className={`vis-option${lang === l ? ' vis-option--on' : ''}`}>
            <input type="radio" name="lang" className="sr-only" checked={lang === l} onChange={() => setLang(l)} />
            {lang === l && <Check size={16} aria-hidden="true" data-testid="selected-mark" />}
            <span lang={l}>{tr(`lang.${l}`)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
