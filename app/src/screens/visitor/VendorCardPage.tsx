import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { DISHES } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import { buildOrderCard } from '../../domain/orderCard';
import { useT } from '../../i18n';
import { useOrder, useProfile } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CardTopBar, VendorCard, VendorWarning } from '../../ui/VendorCard';
import { EmptyOrder } from './OrderPage';
import { ButtonLink } from '../../ui/ButtonLink';
import './visitor.css';

type Answer = 'yes' | 'soldOut' | null;

export default function VendorCardPage() {
  const tr = useT();
  const stallId = useOrder((s) => s.stallId);
  const lines = useOrder((s) => s.lines);
  const profile = useProfile((s) => s.profile);
  const [flipped, setFlipped] = useState(false);
  const [answer, setAnswer] = useState<Answer>(null);
  const stall = stallId ? stallById(stallId) : undefined;

  if (!stall || lines.length === 0) {
    return (
      <main className="screen vis">
        <CardTopBar fallback="/order" />
        <EmptyOrder />
      </main>
    );
  }
  const card = buildOrderCard(stall, lines, DISHES, profile);

  return (
    <main className="screen card-page">
      <CardTopBar stallName={stall.name} fallback="/order" />
      <VendorCard flipped={flipped}>
        <p className="vendor-card__greeting">{card.greeting}</p>
        {card.items.map((item) => (
          <div key={item.text}>
            <p className="vendor-card__item">{item.text}</p>
            {item.note && <p className="vendor-card__note">{item.note}</p>}
          </div>
        ))}
        {card.warnings.map((w) => <VendorWarning key={w.title} title={w.title} body={w.body} />)}
        {card.dietLine && <p className="vendor-card__diet">{card.dietLine}</p>}
        <p className="vendor-card__thanks">{card.thanks}</p>
        <div className="vendor-card__answers">
          <Button variant="ok" onClick={() => setAnswer('yes')}>Có</Button>
          <Button variant="danger-outline" onClick={() => setAnswer('soldOut')}>Hết món</Button>
        </div>
      </VendorCard>

      <div className="card-feedback">
        <p role="status">
          {answer === 'yes' && tr('card.yes')}
          {answer === 'soldOut' && tr('card.soldOut')}
        </p>
        {answer === 'soldOut' && <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>}
      </div>
      <section className="card-english">
        <p className="card-english__label">{tr('card.forYou')}</p>
        <p>{card.english}</p>
      </section>
      <Button variant="secondary" onClick={() => setFlipped((f) => !f)}>
        <RotateCw size={20} aria-hidden="true" />{tr('card.flip')}
      </Button>
      <p className="vis-disclaimer">{tr('welcome.disclaimer')}</p>
    </main>
  );
}
