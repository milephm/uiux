import { SearchX } from 'lucide-react';
import { useT } from '../../i18n';
import { ButtonLink } from '../../ui/ButtonLink';

export default function NotFound() {
  const tr = useT();
  return (
    <main className="flex flex-col items-center gap-4 px-4 pt-16 pb-bottom text-center">
      <span className="grid size-28 place-items-center rounded-full bg-pop text-pop-foreground shadow-float" aria-hidden="true"><SearchX size={48} /></span>
      <h1 className="text-[1.75rem] leading-tight font-black tracking-tight">{tr('notFound.title')}</h1>
      <p className="max-w-72 text-sm text-muted-foreground">{tr('notFound.body')}</p>
      <ButtonLink to="/" size="lg">{tr('notFound.home')}</ButtonLink>
    </main>
  );
}
