import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { dishById } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import { isProfileEmpty } from '../../domain/diet';
import { buildDietQuestion } from '../../domain/orderCard';
import type { Dish, Stall } from '../../domain/types';
import { useT } from '../../i18n';
import { useOrder, useProfile } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CardTopBar, VendorCard } from '../../ui/VendorCard';
import NotFound from './NotFound';
import { ReplaceOrderSheet } from './ReplaceOrderSheet';
import { ButtonLink } from '../../ui/ButtonLink';
import './visitor.css';

export default function DietCardPage() {
  const { dishId } = useParams();
  const dish = dishById(dishId ?? '');
  const stall = dish ? stallById(dish.stallId) : undefined;
  if (!dish || !stall?.listed) return <NotFound />;
  return <DietCard dish={dish} stall={stall} />;
}

type Answer = 'yes' | 'no' | null;

function DietCard({ dish, stall }: { dish: Dish; stall: Stall }) {
  const tr = useT();
  const navigate = useNavigate();
  const profile = useProfile((s) => s.profile);
  const add = useOrder((s) => s.add);
  const replaceWith = useOrder((s) => s.replaceWith);
  const [flipped, setFlipped] = useState(false);
  const [answer, setAnswer] = useState<Answer>(null);
  const [confirmNew, setConfirmNew] = useState(false);

  if (isProfileEmpty(profile)) {
    return (
      <main className="screen vis">
        <h1 className="vis-title">{tr('diet.needProfile')}</h1>
        <p className="vis-intro">{tr('diet.needProfileBody')}</p>
        <ButtonLink to="/welcome">{tr('diet.setProfile')}</ButtonLink>
      </main>
    );
  }
  const { question, english } = buildDietQuestion(stall, dish, profile);

  const onAdd = () => {
    if (add(dish) === 'added') navigate('/order');
    else setConfirmNew(true);
  };

  return (
    <main className="screen card-page">
      <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
      <VendorCard flipped={flipped}>
        <p className="vendor-card__item">{question}</p>
        <div className="vendor-card__answers">
          <Button variant="ok" onClick={() => setAnswer('yes')}>Có</Button>
          <Button variant="danger-outline" onClick={() => setAnswer('no')}>Không</Button>
        </div>
      </VendorCard>

      <div className="card-feedback">
        <p role="status">
          {answer === 'no' && tr('diet.no')}
          {answer === 'yes' && tr('diet.yes')}
        </p>
        {answer === 'no' && <Button onClick={onAdd}>{tr('dish.add')}</Button>}
        {answer === 'yes' && <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>}
        {answer !== null && <Button variant="secondary" onClick={() => setAnswer(null)}>{tr('diet.askAgain')}</Button>}
      </div>
      <section className="card-english">
        <p className="card-english__label">{tr('card.forYou')}</p>
        <p>{english}</p>
      </section>
      <Button variant="secondary" onClick={() => setFlipped((f) => !f)}>
        <RotateCw size={20} aria-hidden="true" />{tr('card.flip')}
      </Button>
      <p className="vis-disclaimer">{tr('welcome.disclaimer')}</p>

      <ReplaceOrderSheet open={confirmNew} dish={dish} onClose={() => setConfirmNew(false)}
        onConfirm={() => { replaceWith(dish); navigate('/order'); }} />
    </main>
  );
}
