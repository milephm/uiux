import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import './ui.css';

/** `backLabel` overrides the announced back control, for the Vietnamese-only screens. */
export function ScreenHeader({ title, back = false, titleLang, backLabel }: {
  title: string; back?: boolean; titleLang?: 'vi'; backLabel?: string;
}) {
  const tr = useT();
  const navigate = useNavigate();
  return (
    <header className="screen-header">
      {back && (
        <button type="button" className="screen-header__back" aria-label={backLabel ?? tr('ui.back')} onClick={() => navigate(-1)}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      )}
      <h1 className="screen-header__title" lang={titleLang}>{title}</h1>
    </header>
  );
}
