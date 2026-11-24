import type { Stall } from '../../domain/types';
import { useT } from '../../i18n';
import { useStalls } from '../../state/catalog';
import { useSaved } from '../../state/stores';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { StallRow } from '../../ui/StallRow';
import { ButtonLink } from '../../ui/ButtonLink';

export default function SavedPage() {
  const tr = useT();
  const ids = useSaved((s) => s.ids);
  const toggle = useSaved((s) => s.toggle);
  const all = useStalls();
  const stalls = ids.map((id) => all.find((s) => s.id === id)).filter((s): s is Stall => s !== undefined && s.listed);

  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      <ScreenHeader title={tr('saved.title')} />
      {stalls.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-lg font-bold">{tr('saved.empty')}</p>
          <ButtonLink to="/explore">{tr('saved.browse')}</ButtonLink>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3 m-0 list-none p-0">
            {stalls.map((stall) => (
              <li key={stall.id} className="flex flex-col gap-2">
                <StallRow stall={stall} />
                <Button variant="secondary" onClick={() => toggle(stall.id)}>
                  {tr('saved.remove')}{' '}<span className="sr-only" lang="vi">{stall.name}</span>
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
