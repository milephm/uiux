import { useT } from '../../i18n';
import { ButtonLink } from '../../ui/ButtonLink';
import './visitor.css';

export default function NotFound() {
  const tr = useT();
  return (
    <main className="screen vis">
      <h1 className="vis-title">{tr('notFound.title')}</h1>
      <p className="vis-intro">{tr('notFound.body')}</p>
      <ButtonLink to="/">{tr('notFound.home')}</ButtonLink>
    </main>
  );
}
