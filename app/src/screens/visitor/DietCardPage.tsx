import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { dietFit, isProfileEmpty } from '../../domain/diet';
import { buildDietQuestions } from '../../domain/orderCard';
import { SUBSTANCES } from '../../domain/substances';
import type { Dish, Stall } from '../../domain/types';
import { useT } from '../../i18n';
import { useDish, useStall } from '../../state/catalog';
import { useProfile, useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { CardTopBar, VendorCard } from '../../ui/VendorCard';
import NotFound from './NotFound';
import { useAddToOrder } from './useAddToOrder';
import { ButtonLink } from '../../ui/ButtonLink';

export default function DietCardPage() {
  const { dishId } = useParams();
  const dish = useDish(dishId ?? '');
  const stall = useStall(dish?.stallId ?? '');
  if (!dish || !stall?.listed) return <NotFound />;
  return <DietCard dish={dish} stall={stall} />;
}

type Outcome = 'safe' | 'unsafe' | null;
type Feedback = 'contains_yes' | 'contains_no' | 'omit_yes' | 'omit_no' | 'unsure' | null;

const FEEDBACK_KEY = {
  contains_yes: 'diet.yes', contains_no: 'diet.no', omit_yes: 'diet.omitYes', omit_no: 'diet.omitNo', unsure: 'diet.unsure',
} as const;

function DietCard({ dish, stall }: { dish: Dish; stall: Stall }) {
  const tr = useT();
  const navigate = useNavigate();
  const profile = useProfile((s) => s.profile);
  const lang = useSettings((s) => s.lang);
  const address = useSettings((s) => s.address);
  const [flipped, setFlipped] = useState(false);
  const [step, setStep] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [earlier, setEarlier] = useState<Exclude<Feedback, null>[]>([]);
  const { start: onAdd, sheets, kept } = useAddToOrder(dish, () => navigate('/order'));

  if (isProfileEmpty(profile)) {
    return (
      <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
        <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight">{tr('diet.needProfile')}</h1>
        <p className="text-sm text-muted-foreground">{tr('diet.needProfileBody')}</p>
        <ButtonLink to="/welcome/profile">{tr('diet.setProfile')}</ButtonLink>
      </main>
    );
  }
  const fit = dietFit(dish, profile);
  if (fit.fit === 'not_for_you') {
    return (
      <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
        <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight" lang="vi">{dish.nameVi}</h1>
        <p className="text-sm text-muted-foreground">{tr('diet.notForYou', { list: fit.substances.map((s) => SUBSTANCES[s][lang]).join(', ') })}</p>
        <ButtonLink to="/explore">{tr('card.findAnother')}</ButtonLink>
      </main>
    );
  }
  const questions = buildDietQuestions(stall, dish, profile, address);
  if (questions.length === 0) {
    return (
      <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
        <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight" lang="vi">{dish.nameVi}</h1>
        <p className="text-sm text-muted-foreground">{tr('diet.nothingToAsk')}</p>
        <ButtonLink to={`/dish/${dish.id}`}>{tr('diet.backToDish')}</ButtonLink>
      </main>
    );
  }
  const current = questions[step]!;

  const answer = (yes: boolean | 'unsure') => {
    if (yes === 'unsure') {
      // A vendor who is not sure is not a safe answer for an allergy or a diet.
      setFeedback('unsure');
      setOutcome('unsafe');
      return;
    }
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
    <main className="paper flex min-h-dvh flex-col gap-4 px-4 pt-2 pb-6">
      <CardTopBar stallName={stall.name} fallback={`/dish/${dish.id}`} />
      {questions.length > 1 && outcome === null && (
        <p className="text-sm font-bold text-muted-foreground">{tr('diet.step', { n: step + 1, total: questions.length })}</p>
      )}
      <VendorCard flipped={flipped}>
        <p className="text-[3.5rem] leading-[3.75rem] font-extrabold">{current.question}</p>
        <div className="grid grid-cols-2 gap-3 [&>button]:min-h-22 [&>button]:text-[2.25rem] [&>button]:leading-[2.625rem] [&>button]:[overflow-wrap:anywhere] [&>button:disabled]:cursor-not-allowed [&>button:disabled]:border-2 [&>button:disabled]:border-dashed [&>button:disabled]:border-muted-foreground [&>button:disabled]:bg-band [&>button:disabled]:text-muted-foreground [&>button:disabled]:opacity-100">
          <Button variant="secondary" disabled={outcome !== null} onClick={() => answer(true)}>{current.kind === 'contains' ? 'Có' : 'Được'}</Button>
          <Button variant="secondary" disabled={outcome !== null} onClick={() => answer(false)}>{current.kind === 'contains' ? 'Không' : 'Không được'}</Button>
          <Button variant="secondary" className="col-span-2" disabled={outcome !== null} onClick={() => answer('unsure')}>Không chắc</Button>
        </div>
      </VendorCard>

      <div className="flex flex-col items-start gap-2 font-bold empty:hidden [&>.sb-btn]:self-stretch">
        {outcome !== null && earlier.map((f, i) => <p key={i} className="text-sm font-bold text-muted-foreground">{tr('diet.step', { n: i + 1, total: questions.length })}: {tr(FEEDBACK_KEY[f])}</p>)}
        <p role="status">{feedback !== null && tr(FEEDBACK_KEY[feedback])}</p>
        {kept && <p role="status">{tr('dish.kept')}</p>}
        {outcome === 'safe' && <Button onClick={onAdd}>{tr('dish.add')}</Button>}
        {outcome === 'unsafe' && <ButtonLink to="/explore" variant="secondary">{tr('card.findAnother')}</ButtonLink>}
        {feedback !== null && <Button variant="secondary" onClick={restart}>{tr('diet.askAgain')}</Button>}
      </div>
      <section className="outline-sun flex flex-col gap-2 rounded-2xl bg-band p-4">
        <p className="text-xs font-bold text-muted-foreground uppercase">{tr('card.forYou')}</p>
        <p>{current.english}</p>
      </section>
      <Button variant="secondary" onClick={() => setFlipped((f) => !f)}>
        <RotateCw size={20} aria-hidden="true" />{tr('card.flip')}
      </Button>
      <p className="outline-sun rounded-xl bg-band p-3 text-sm">{tr('welcome.disclaimer')}</p>

      {sheets}
    </main>
  );
}
