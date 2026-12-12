import { useEffect, useRef, useState } from 'react';
import { Ban, Check, MessageCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { buildOrderCard, readableOrder } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useDishes, useStall } from '../../state/catalog';
import { useGuideSheet } from '../../state/guideSheet';
import { useOrder, useProfile } from '../../state/stores';
import { Button } from '../../ui/Button';
import { Phrasebook } from '../../ui/Phrasebook';
import { SayButton } from '../../ui/SayButton';
import { Sheet } from '../../ui/Sheet';
import { CardTopBar, TurnBar, VendorCard, VendorWarning } from '../../ui/VendorCard';
import type { CardTone } from '../../ui/VendorCard';
import { EmptyOrder } from './OrderPage';
import { ButtonLink } from '../../ui/ButtonLink';

/** `cannot`: the stall has the dish but cannot make it the way the card asks (a diet, an allergy or a note). */
type Answer = 'yes' | 'soldOut' | 'cannot' | null;

const TONE: Record<Exclude<Answer, null>, CardTone> = { yes: 'ok', soldOut: 'warn', cannot: 'danger' };
const BANNER = {
  yes: { Icon: Check, look: 'bg-ok-solid text-ok-solid-foreground' },
  soldOut: { Icon: X, look: 'bg-warn text-warn-foreground' },
  cannot: { Icon: Ban, look: 'bg-chili text-chili-foreground' },
} as const;

export default function VendorCardPage() {
  const tr = useT();
  const stallId = useOrder((s) => s.stallId);
  const lines = useOrder((s) => s.lines);
  const notes = useOrder((s) => s.notes);
  const custom = useOrder((s) => s.custom);
  const profile = useProfile((s) => s.profile);
  const [flipped, setFlipped] = useState(false);
  const [answer, setAnswer] = useState<Answer>(null);
  const [phrasesOpen, setPhrasesOpen] = useState(false);
  const dishes = useDishes();
  const stall = useStall(stallId ?? '');
  const clear = useOrder((s) => s.clear);
  const navigate = useNavigate();
  const panel = useRef<HTMLDivElement>(null);
  // The vendor has the order: the visitor is done with it.
  const done = () => { clear(); void navigate('/', { replace: true }); };

  // The visitor turns the phone back to read the answer: bring it to the top and buzz once.
  useEffect(() => {
    if (answer === null) return;
    panel.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    navigator.vibrate?.(answer === 'yes' ? 80 : [120, 60, 120]);
  }, [answer]);

  if (!stall || lines.length === 0) {
    return (
      <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
        <CardTopBar fallback="/order" />
        <EmptyOrder />
      </main>
    );
  }
  const card = buildOrderCard(stall, lines, dishes, profile, notes, custom);
  // "Hết món" alone cannot say "I have it, but not like that": the card offers it whenever it asks for something.
  // The chosen answer is outlined, the others fade, so both people see which one was tapped.
  const picked = (a: Exclude<Answer, null>) => (answer === null ? '' : answer === a ? 'ring-4 ring-paper-ink' : 'opacity-40');
  const spoken = readableOrder(card);
  const asksSomething = card.warnings.length > 0 || Boolean(card.dietLine || card.noteLine || card.customLine);

  return (
    <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
      <TurnBar title={tr('card.turn')} fallback="/order" onFlip={() => setFlipped((f) => !f)} />
      {answer !== null && (
        <div ref={panel} className="flex scroll-mt-2 flex-col gap-3 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
          <p role="status" className={`flex items-center gap-3 rounded-[1.5rem] p-4 text-2xl leading-8 font-black ${BANNER[answer].look}`}>
            {(() => { const { Icon } = BANNER[answer]; return <Icon size={36} strokeWidth={3} className="shrink-0" aria-hidden="true" />; })()}
            <span>{answer === 'yes' ? tr('card.yes') : answer === 'cannot' ? tr('card.cannot') : tr('card.soldOut')}</span>
          </p>
          {answer === 'yes' && (
            <div className="flex flex-col items-start gap-2 font-bold [&>.sb-btn]:self-stretch">
              <p className="font-normal">{tr('card.yes.next')}</p>
              <Button onClick={done}>{tr('card.done')}</Button>
              <Button variant="secondary" onClick={() => useGuideSheet.getState().setOpen(true)}>{tr('home.guide')}</Button>
            </div>
          )}
          {answer === 'soldOut' && (
            <div className="flex flex-col gap-2">
              <p className="font-bold">{tr('card.soldOut.next')}</p>
              <ButtonLink to="/order" variant="secondary">{tr('card.soldOut.again')}</ButtonLink>
              <ButtonLink to="/explore" variant="secondary" onClick={() => clear()}>{tr('card.findAnother')}</ButtonLink>
            </div>
          )}
          {answer === 'cannot' && (
            <div className="flex flex-col gap-2">
              <p className="font-bold">{tr('card.cannot.next')}</p>
              <ButtonLink to="/order" variant="secondary">{tr('card.cannot.change')}</ButtonLink>
              <ButtonLink to="/explore" variant="secondary" onClick={() => clear()}>{tr('card.findAnother')}</ButtonLink>
            </div>
          )}
        </div>
      )}
      <VendorCard flipped={flipped} tone={answer === null ? undefined : TONE[answer]}>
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
        {spoken && (
          <SayButton text={spoken} name={tr('say.orderName')} label="Nghe câu gọi món" stopLabel="Dừng"
            className="self-start border-2 border-paper-ink text-base" />
        )}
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
          <Button variant="ok" className={picked('yes')} aria-pressed={answer === 'yes'} onClick={() => setAnswer('yes')}><Check size={28} aria-hidden="true" />Có</Button>
          <Button variant="secondary" className={`border-2 border-paper-ink ${picked('soldOut')}`} aria-pressed={answer === 'soldOut'} onClick={() => setAnswer('soldOut')}><X size={28} aria-hidden="true" />Hết món</Button>
          {asksSomething && (
            <Button variant="secondary" className={`col-span-2 border-2 border-paper-ink ${picked('cannot')}`} aria-pressed={answer === 'cannot'} onClick={() => setAnswer('cannot')}><Ban size={28} aria-hidden="true" />Không làm được</Button>
          )}
        </div>
      </VendorCard>

      {answer === null && (
        <p role="status" className="rounded-[1.25rem] bg-band px-4 py-3 text-sm font-bold text-muted-foreground">{tr('card.answerHint')}</p>
      )}
      <section className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-band p-4">
        <p className="text-xs font-bold text-muted-foreground uppercase">{tr('card.forYou')}</p>
        <p>{card.english}</p>
      </section>
      <Button variant="secondary" onClick={() => setPhrasesOpen(true)}>
        <MessageCircle size={20} aria-hidden="true" />{tr('phrases.title')}
      </Button>
      <Sheet open={phrasesOpen} onClose={() => setPhrasesOpen(false)} title={tr('phrases.title')}>
        <Phrasebook />
      </Sheet>
      <p className="outline-sun rounded-[1.25rem] bg-band p-3.5 text-sm">{tr('welcome.disclaimer')}</p>
    </main>
  );
}
