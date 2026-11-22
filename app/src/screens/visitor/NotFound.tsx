import { Link } from 'react-router-dom';
import { useT } from '../../i18n';
import './visitor.css';

export default function NotFound() {
  const tr = useT();
  return (
    <main className="screen vis">
      <h1 className="vis-title">{tr('notFound.title')}</h1>
      <p className="vis-intro">{tr('notFound.body')}</p>
      <Link to="/" className="btn btn--primary">{tr('notFound.home')}</Link>
    </main>
  );
}
