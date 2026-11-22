import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import './ui.css';

export function ScreenHeader({ title, back = false }: { title: string; back?: boolean }) {
  const tr = useT();
  const navigate = useNavigate();
  return (
    <header className="screen-header">
      {back && (
        <button type="button" className="screen-header__back" aria-label={tr('ui.back')} onClick={() => navigate(-1)}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      )}
      <h1 className="screen-header__title">{title}</h1>
    </header>
  );
}
