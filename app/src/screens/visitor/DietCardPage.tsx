import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { dishById } from '../../data/dishes';
import { stallById } from '../../data/stalls';
import { dietFit, isProfileEmpty } from '../../domain/diet';
import { buildDietQuestions } from '../../domain/orderCard';
import { SUBSTANCES } from '../../domain/substances';
import type { Dish, Stall } from '../../domain/types';
import { useT } from '../../i18n';
import { useProfile, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CardTopBar, VendorCard } from '../../ui/VendorCard';
import NotFound from './NotFound';
import { useAddToOrder } from './useAddToOrder';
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
  const lang = useSettings((s) => s.lang);
  const [flipped, setFlipped] = useState(false);
  const [step, setStep] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [earlier, setEarlier] = useState<Exclude<Feedback, null>[]>([]);
  const { start: onAdd, sheets, kept } = useAddToOrder(dish, () => navigate('/order'));

  if (isProfileEmpty(profile)) {
    return (
      <main className="screen vis">
        <h1 className="vis-title">{tr('diet.needProfile')}</h1>
        <p className="vis-intro">{tr('diet.needProfileBody')}</p>
        <ButtonLink to="/welcome">{tr('diet.setProfile')}</ButtonLink>
      </main>
    );
  }
  const fit = dietFit(dish, profile);
  if (fit.fit === 'not_for_you') {
    return (
      <main className="screen vis">
        <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
        <h1 className="vis-title" lang="vi">{dish.nameVi}</h1>
        <p className="vis-intro">{tr('diet.notForYou', { list: fit.substances.map((s) => SUBSTANCES[s][lang]).join(', ') })}</p>
        <ButtonLink to="/explore">{tr('card.findAnother')}</ButtonLink>
      </main>
    );
  }
  const questions = buildDietQuestions(stall, dish, profile);
  if (questions.length === 0) {
    return (
      <main className="screen vis">
        <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
        <h1 className="vis-title" lang="vi">{dish.nameVi}</h1>
        <p className="vis-intro">{tr('diet.nothingToAsk')}</p>
        <ButtonLink to={`/dish/${dish.id}`}>{tr('diet.backToDish')}</ButtonLink>
      </main>
    );
  }
  const current = questions[step]!;

  const answer = (yes: boolean) => {
    const contains = current.kind === 'contains';
    // "Contains: yes" and "can be left out: no" are the unsafe answers.
    const unsafe = contains ? yes : !yes;
    if (!unsafe && step + 1 < questions.length) {
      // On to the next question. The answer just given is shown again with the outcome, not under the next question.
      setEarlier((e) => [...e, contains ? 'contains_no' : 'omit_yes']);
      setFeedback(null);
      setStep(step + 1);
      return;
    }
    setFeedback(contains ? (yes ? 'contains_yes' : 'contains_no') : (yes ? 'omit_yes' : 'omit_no'));
    setOutcome(unsafe ? 'unsafe' : 'safe');
  };
  const restart = () => { setStep(0); setOutcome(null); setFeedback(null); setEarlier([]); };

  return (
    <main className="screen card-page">
      <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
      {questions.length > 1 && outcome === null && (
        <p className="card-step">{tr('diet.step', { n: step + 1, total: questions.length })}</p>
      )}
      <VendorCard flipped={flipped}>
        <p className="vendor-card__item">{current.question}</p>
        <div className="vendor-card__answers">
          <Button variant="secondary" disabled={outcome !== null} onClick={() => answer(true)}>{current.kind === 'contains' ? 'Có' : 'Được'}</Button>
          <Button variant="secondary" disabled={outcome !== null} onClick={() => answer(false)}>{current.kind === 'contains' ? 'Không' : 'Không được'}</Button>
        </div>
      </VendorCard>

      <div className="card-feedback">
        {outcome !== null && earlier.map((f, i) => <p key={i} className="card-step">{tr('diet.step', { n: i + 1, total: questions.length })}: {tr(FEEDBACK_KEY[f])}</p>)}
        <p role="status">{feedback !== null && tr(FEEDBACK_KEY[feedback])}</p>
        {kept && <p role="status">{tr('dish.kept')}</p>}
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

      {sheets}
    </main>
  );
}
