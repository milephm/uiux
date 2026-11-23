import { Link } from 'react-router-dom';
import { stallById } from '../data/stalls';
import type { Dish } from '../domain/types';
import { useSettings } from '../state/stores';
import { DishArt } from './DishArt';
import { FitBadge } from './FitBadge';
import { formatPrice } from './format';
import './ui.css';

export function DishCard({ dish }: { dish: Dish }) {
  const lang = useSettings((s) => s.lang);
  const stall = stallById(dish.stallId);
  return (
    <Link to={`/dish/${dish.id}`} className="dish-card">
      <div className="dish-card__art">
        <DishArt dish={dish} />
        <div className="dish-card__fit"><FitBadge dish={dish} /></div>
      </div>
      <div className="dish-card__body">
        <span className="dish-card__name" lang="vi">{dish.nameVi}</span>
        <span className="dish-card__desc">{dish.desc[lang]}</span>
        <span className="dish-card__price">{formatPrice(dish.price)}</span>
        {stall && <span className="dish-card__stall" lang="vi">{stall.name}</span>}
      </div>
    </Link>
  );
}
