import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { dishById } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import { isProfileEmpty } from '../../domain/diet';
import { buildDietQuestions } from '../../domain/orderCard';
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

type Outcome = 'safe' | 'unsafe' | null;
type Feedback = 'contains_yes' | 'contains_no' | 'omit_yes' | 'omit_no' | null;

const FEEDBACK_KEY = {
  contains_yes: 'diet.yes', contains_no: 'diet.no', omit_yes: 'diet.omitYes', omit_no: 'diet.omitNo',
} as const;

function DietCard({ dish, stall }: { dish: Dish; stall: Stall }) {
  const tr = useT();
  const navigate = useNavigate();
  const profile = useProfile((s) => s.profile);
  const add = useOrder((s) => s.add);
  const replaceWith = useOrder((s) => s.replaceWith);
  const [flipped, setFlipped] = useState(false);
  const [step, setStep] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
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
  const questions = buildDietQuestions(stall, dish, profile);
  if (questions.length === 0) {
    return (
      <main className="screen vis">
        <h1 className="vis-title">{dish.nameVi}</h1>
        <p className="vis-intro">{tr('diet.nothingToAsk')}</p>
        <ButtonLink to={`/dish/${dish.id}`}>{tr('diet.backToDish')}</ButtonLink>
      </main>
    );
  }
  const current = questions[step]!;

  const answer = (yes: boolean) => {
    const contains = current.kind === 'contains';
    setFeedback(contains ? (yes ? 'contains_yes' : 'contains_no') : (yes ? 'omit_yes' : 'omit_no'));
    // "Contains: yes" and "can be left out: no" are the unsafe answers.
    const unsafe = contains ? yes : !yes;
    if (unsafe) setOutcome('unsafe');
    else if (step + 1 < questions.length) setStep(step + 1);
    else setOutcome('safe');
  };
  const restart = () => { setStep(0); setOutcome(null); setFeedback(null); };

  const onAdd = () => {
    if (add(dish) === 'added') navigate('/order');
    else setConfirmNew(true);
  };

  return (
    <main className="screen card-page">
      <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
      {questions.length > 1 && outcome === null && (
        <p className="card-step">{tr('diet.step', { n: step + 1, total: questions.length })}</p>
      )}
      <VendorCard flipped={flipped}>
        <p className="vendor-card__item">{current.question}</p>
        <div className="vendor-card__answers">
          <Button variant="ok" onClick={() => answer(true)}>{current.kind === 'contains' ? 'Có' : 'Được'}</Button>
          <Button variant="danger-outline" onClick={() => answer(false)}>{current.kind === 'contains' ? 'Không' : 'Không được'}</Button>
        </div>
      </VendorCard>

      <div className="card-feedback">
        <p role="status">{feedback !== null && tr(FEEDBACK_KEY[feedback])}</p>
        {outcome === 'safe' && <Button onClick={onAdd}>{tr('dish.add')}</Button>}
        {outcome === 'unsafe' && <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>}
        {feedback !== null && <Button variant="secondary" onClick={restart}>{tr('diet.askAgain')}</Button>}
      </div>
      <section className="card-english">
        <p className="card-english__label">{tr('card.forYou')}</p>
        <p>{current.english}</p>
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
