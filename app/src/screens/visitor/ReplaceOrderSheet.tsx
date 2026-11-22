import type { Dish } from '../../domain/types';
import { stallById } from '../../data/stalls';
import { useT } from '../../i18n';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import './visitor.css';

/** Asks before replacing an order from another stall with `dish` (doc 03 V5). */
export function ReplaceOrderSheet({ open, dish, onConfirm, onClose }: {
  open: boolean; dish: Dish; onConfirm: () => void; onClose: () => void;
}) {
  const tr = useT();
  const stall = stallById(dish.stallId);
  const [titleBefore = '', titleAfter = ''] = tr('dish.newOrder.title', { stall: '' }).split('');
  return (
    <Sheet open={open} onClose={onClose}
      title={<>{titleBefore}<span lang="vi">{stall?.name}</span>{titleAfter}</>}>
      <p>{tr('dish.newOrder.body')}</p>
      <div className="vis-actions">
        <Button onClick={onConfirm}>{tr('dish.newOrder.confirm')}</Button>
        <Button variant="secondary" onClick={onClose}>{tr('dish.newOrder.keep')}</Button>
      </div>
    </Sheet>
  );
}
