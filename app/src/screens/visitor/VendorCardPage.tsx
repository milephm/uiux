import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { buildOrderCard } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useDishes, useStall } from '../../state/catalog';
import { useGuideSheet } from '../../state/guideSheet';
import { useOrder, useProfile } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CardTopBar, VendorCard, VendorWarning } from '../../ui/VendorCard';
import { EmptyOrder } from './OrderPage';
import { ButtonLink } from '../../ui/ButtonLink';

type Answer = 'yes' | 'soldOut' | null;

export default function VendorCardPage() {
  const tr = useT();
  const stallId = useOrder((s) => s.stallId);
  const lines = useOrder((s) => s.lines);
  const profile = useProfile((s) => s.profile);
  const [flipped, setFlipped] = useState(false);
  const [answer, setAnswer] = useState<Answer>(null);
  const dishes = useDishes();
  const stall = useStall(stallId ?? '');
  const clear = useOrder((s) => s.clear);
  const navigate = useNavigate();
  // The vendor has the order: the visitor is done with it.
  const done = () => { clear(); void navigate('/', { replace: true }); };

  if (!stall || lines.length === 0) {
    return (
      <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
        <CardTopBar fallback="/order" />
        <EmptyOrder />
      </main>
    );
  }
  const card = buildOrderCard(stall, lines, dishes, profile);

  return (
    <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
      <CardTopBar stallName={stall.name} fallback="/order" />
      <VendorCard flipped={flipped}>
        <p className="text-[2.25rem] leading-[2.625rem] font-bold">{card.greeting}</p>
        {card.items.map((item) => (
          <div key={item.text}>
            <p className="text-[3.5rem] leading-[3.75rem] font-extrabold">{item.text}</p>
            {item.note && <p className="text-[2.25rem] leading-[2.625rem] font-bold">{item.note}</p>}
          </div>
        ))}
        {card.warnings.map((w) => <VendorWarning key={w.title} title={w.title} body={w.body} />)}
        {card.dietLine && <p className="text-2xl leading-[1.875rem] font-medium">{card.dietLine}</p>}
        <p className="text-2xl leading-[1.875rem] font-medium">{card.thanks}</p>
        <div className="grid grid-cols-2 gap-3 [&>button]:min-h-22 [&>button]:rounded-[1.5rem] [&>button]:text-[2.25rem] [&>button]:leading-[2.625rem] [&>button]:[overflow-wrap:anywhere] [&>button:disabled]:cursor-not-allowed [&>button:disabled]:border-2 [&>button:disabled]:border-dashed [&>button:disabled]:border-muted-foreground [&>button:disabled]:bg-band [&>button:disabled]:text-muted-foreground [&>button:disabled]:opacity-100">
          <Button variant="ok" onClick={() => setAnswer('yes')}>Có</Button>
          <Button variant="danger-outline" onClick={() => setAnswer('soldOut')}>Hết món</Button>
        </div>
      </VendorCard>

      <div className="flex flex-col items-start gap-2 font-bold empty:hidden [&>.sb-btn]:self-stretch">
        <p role="status">
          {answer === 'yes' && tr('card.yes')}
          {answer === 'soldOut' && tr('card.soldOut')}
        </p>
        {answer === 'yes' && (
          <>
            <p className="font-normal">{tr('card.yes.next')}</p>
            <Button onClick={done}>{tr('card.done')}</Button>
            <Button variant="secondary" onClick={() => useGuideSheet.getState().setOpen(true)}>{tr('home.guide')}</Button>
          </>
        )}
        {answer === 'soldOut' && <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>}
      </div>
      <section className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-band p-4">
        <p className="text-xs font-bold text-muted-foreground uppercase">{tr('card.forYou')}</p>
        <p>{card.english}</p>
      </section>
      <Button variant="secondary" onClick={() => setFlipped((f) => !f)}>
        <RotateCw size={20} aria-hidden="true" />{tr('card.flip')}
      </Button>
      <p className="outline-sun rounded-[1.25rem] bg-band p-3.5 text-sm">{tr('welcome.disclaimer')}</p>
    </main>
  );
}
