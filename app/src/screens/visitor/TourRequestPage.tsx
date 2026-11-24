import { CircleCheck, CircleX, Clock } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { t, useT } from '../../i18n';
import type { TKey } from '../../i18n';
import type { BookingRequest } from '../../domain/types';
import { useBookingCache, useBookingSync } from '../../state/bookingSync';
import { useSettings } from '../../state/stores';
import { ButtonLink } from '../../ui/ButtonLink';
import { formatDate, peopleKey } from '../../ui/format';
import { ScreenHeader } from '../../ui/ScreenHeader';
import NotFound from './NotFound';
import './visitor.css';

const LOOK: Record<BookingRequest['status'], { Icon: LucideIcon; label: TKey }> = {
  pending: { Icon: Clock, label: 'tour.status.pending' },
  confirmed: { Icon: CircleCheck, label: 'tour.status.confirmed' },
  declined: { Icon: CircleX, label: 'tour.status.declined' },
};

/** Icon and word together, so the status never relies on colour alone. */
export function StatusChip({ status }: { status: BookingRequest['status'] }) {
  const tr = useT();
  const { Icon, label } = LOOK[status];
  return (
    <span className={`vis-status vis-status--${status}`}>
      <Icon size={16} aria-hidden="true" />
      {tr(label)}
    </span>
  );
}

export default function TourRequestPage() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const { requestId } = useParams();
  const id = requestId ?? '';
  useBookingSync(id === '' ? [] : [id]);
  const booking = useBookingCache((s) => s.byId[id]);
  const gone = useBookingCache((s) => s.gone[id] === true);
  if (gone || id === '') return <NotFound />;
  if (!booking) {
    return (
      <main className="screen vis" aria-busy="true">
        <ScreenHeader title={tr('tour.request.title')} back />
      </main>
    );
  }

  const next = booking.status === 'confirmed'
    ? t(lang, 'tour.next.confirmed', { slot: booking.slot, date: formatDate(lang, booking.date) })
    : tr(`tour.next.${booking.status}` as TKey);

  return (
    <main className="screen vis">
      <ScreenHeader title={tr('tour.request.title')} back />
      <section aria-labelledby="req-summary" className="vis-card">
        <h2 id="req-summary" className="vis-section-title">{tr('tour.request.summary')}</h2>
        <StatusChip status={booking.status} />
        <p>{next}</p>
        <dl className="vis-summary">
          <div><dt>{tr('tour.date')}</dt><dd>{formatDate(lang, booking.date)}</dd></div>
          <div><dt>{tr('tour.slot')}</dt><dd>{booking.slot}</dd></div>
          <div><dt>{tr('tour.groupHeading')}</dt><dd>{tr(peopleKey(booking.groupSize), { n: booking.groupSize })}</dd></div>
          <div><dt>{tr('tour.contactName')}</dt><dd>{booking.contactName}</dd></div>
          <div><dt>{tr('tour.request.contact')}</dt><dd>{booking.contact}</dd></div>
          {booking.dietNote.trim() !== '' && <div><dt>{tr('tour.request.diet')}</dt><dd>{booking.dietNote}</dd></div>}
        </dl>
      </section>
      <ButtonLink to="/tour" variant="secondary">{tr('tour.request.back')}</ButtonLink>
    </main>
  );
}
