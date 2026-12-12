import { useState } from 'react';
import { Ban, Check, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { buildOrderCard } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useDishes, useStall } from '../../state/catalog';
import { useGuideSheet } from '../../state/guideSheet';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CardTopBar, TurnBar, VendorCard, VendorWarning } from '../../ui/VendorCard';
import { EmptyOrder } from './OrderPage';
import { ButtonLink } from '../../ui/ButtonLink';

/** `cannot`: the stall has the dish but cannot make it the way the card asks (a diet, an allergy or a note). */
type Answer = 'yes' | 'soldOut' | 'cannot' | null;

export default function VendorCardPage() {
  const tr = useT();
  const stallId = useOrder((s) => s.stallId);
  const lines = useOrder((s) => s.lines);
  const notes = useOrder((s) => s.notes);
  const custom = useOrder((s) => s.custom);
  const address = useSettings((s) => s.address);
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
  const card = buildOrderCard(stall, lines, dishes, profile, notes, address, custom);
  // "Hết món" alone cannot say "I have it, but not like that": the card offers it whenever it asks for something.
  const asksSomething = card.warnings.length > 0 || Boolean(card.dietLine || card.noteLine || card.customLine);

  return (
    <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
      <TurnBar title={tr('card.turn')} fallback="/order" onFlip={() => setFlipped((f) => !f)} />
      <VendorCard flipped={flipped}>
        {card.warnings.map((w) => <VendorWarning key={w.title} title={w.title} body={w.body} />)}
        <p className="text-xl leading-7 font-bold">{card.greeting}</p>
        <div className="flex flex-col gap-2">
          {card.items.map((item) => (
            <div key={item.text}>
              <p className="text-[2.25rem] leading-[2.75rem] font-extrabold">{item.text}</p>
              {item.note && <p className="text-xl leading-7 font-bold">{item.note}</p>}
            </div>
          ))}
        </div>
        {(card.dietLine || card.noteLine || card.customLine) && (
          <div className="flex flex-col gap-1.5 border-t-2 border-paper-ink pt-4">
            {card.dietHeading && <p className="text-2xl leading-8 font-black">{card.dietHeading}</p>}
            {card.dietLine && <p className="text-lg leading-7 font-bold">{card.dietLine}</p>}
            {card.noteLine && <p className="text-lg leading-7 font-bold">{card.noteLine}</p>}
            {card.customLine && <p className="text-lg leading-7 font-bold [overflow-wrap:anywhere]">{card.customLine}</p>}
          </div>
        )}
        <p className="text-lg leading-7 font-bold">{card.question}</p>
        <div className="grid grid-cols-2 gap-3 [&>button]:min-h-[4.75rem] [&>button]:rounded-[1.5rem] [&>button]:text-[1.75rem] [&>button]:leading-9 [&>button]:whitespace-nowrap">
          <Button variant="ok" onClick={() => setAnswer('yes')}><Check size={28} aria-hidden="true" />Có</Button>
          <Button variant="secondary" className="border-2 border-paper-ink" onClick={() => setAnswer('soldOut')}><X size={28} aria-hidden="true" />Hết món</Button>
          {asksSomething && (
            <Button variant="secondary" className="col-span-2 border-2 border-paper-ink" onClick={() => setAnswer('cannot')}><Ban size={28} aria-hidden="true" />Không làm được</Button>
          )}
        </div>
      </VendorCard>

      <p role="status" className="rounded-[1.25rem] bg-band px-4 py-3 text-sm font-bold text-muted-foreground">
        {answer === null ? tr('card.answerHint') : answer === 'yes' ? tr('card.yes') : answer === 'cannot' ? tr('card.cannot') : tr('card.soldOut')}
      </p>
      {answer === 'yes' && (
        <div className="flex flex-col items-start gap-2 font-bold [&>.sb-btn]:self-stretch">
          <p className="font-normal">{tr('card.yes.next')}</p>
          <Button onClick={done}>{tr('card.done')}</Button>
          <Button variant="secondary" onClick={() => useGuideSheet.getState().setOpen(true)}>{tr('home.guide')}</Button>
        </div>
      )}
      {answer === 'soldOut' && <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>}
      {answer === 'cannot' && (
        <div className="flex flex-col gap-2">
          <p>{tr('card.cannot.next')}</p>
          <ButtonLink to="/order" variant="secondary">{tr('card.cannot.change')}</ButtonLink>
          <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>
        </div>
      )}
      <section className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-band p-4">
        <p className="text-xs font-bold text-muted-foreground uppercase">{tr('card.forYou')}</p>
        <p>{card.english}</p>
      </section>
      <p className="outline-sun rounded-[1.25rem] bg-band p-3.5 text-sm">{tr('welcome.disclaimer')}</p>
    </main>
  );
}
