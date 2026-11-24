import { useT } from '../../i18n';
import { ButtonLink } from '../../ui/ButtonLink';

export default function NotFound() {
  const tr = useT();
  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight">{tr('notFound.title')}</h1>
      <p className="text-sm text-muted-foreground">{tr('notFound.body')}</p>
      <ButtonLink to="/">{tr('notFound.home')}</ButtonLink>
    </main>
  );
}
