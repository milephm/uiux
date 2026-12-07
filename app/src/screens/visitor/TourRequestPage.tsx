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
    <span data-status={status}
      className={`outline-sun inline-flex min-h-8 items-center gap-1 self-start rounded-full bg-band px-3 text-sm font-bold ${status === 'confirmed' ? 'text-ok' : 'text-foreground'}`}>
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
      <main className="px-4 pt-2 pb-bottom flex flex-col gap-4" aria-busy="true">
        <ScreenHeader title={tr('tour.request.title')} back />
        <p role="status" className="rounded-[1.5rem] bg-band p-4 text-sm text-muted-foreground">{tr('tour.request.loading')}</p>
      </main>
    );
  }

  const next = booking.status === 'confirmed'
    ? t(lang, 'tour.next.confirmed', { slot: booking.slot, date: formatDate(lang, booking.date) })
    : tr(`tour.next.${booking.status}` as TKey);

  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      <ScreenHeader title={tr('tour.request.title')} back />
      <section aria-labelledby="req-summary" className="outline-sun flex flex-col gap-3 rounded-[1.75rem] bg-band p-5">
        <h2 id="req-summary" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('tour.request.summary')}</h2>
        <StatusChip status={booking.status} />
        <p>{next}</p>
        <dl className="m-0 flex flex-col gap-2 [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-bold [&_dd]:[overflow-wrap:anywhere] [&_dt]:text-muted-foreground [&>div]:flex [&>div]:justify-between [&>div]:gap-3">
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
