import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CircleCheck, CircleX, X } from 'lucide-react';
import { useT } from '../i18n';
import { useBookingCache, useBookingSync } from '../state/bookingSync';
import { untold, useBookingTold } from '../state/bookingNotices';
import { useMyBookings, useSettings } from '../state/stores';
import { formatDate } from './format';

/**
 * Tells the visitor, on whatever screen they are, when the association answers one of their tour requests
 * (the request is also answered by SMS or e-mail, simulated). Each answer is shown once; opening the request
 * or closing the notice marks it as told. Only requests still waiting are asked about.
 */
export function BookingNotice() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const { pathname } = useLocation();
  const ids = useMyBookings((s) => s.ids);
  const byId = useBookingCache((s) => s.byId);
  const told = useBookingTold((s) => s.told);
  const tell = useBookingTold((s) => s.tell);
  // Ask only about requests not answered yet; an answered one does not change by itself.
  const waiting = ids.filter((id) => byId[id]?.status !== 'confirmed' && byId[id]?.status !== 'declined');
  useBookingSync(waiting);

  const booking = untold(ids.flatMap((id) => byId[id] ?? []), told);
  const path = booking ? `/tour/requests/${booking.id}` : '';
  const onItsPage = booking !== undefined && pathname === path;
  // On the request's own page the answer is already in view: that counts as told.
  useEffect(() => { if (onItsPage) tell(booking.id, booking.status); }, [onItsPage, booking, tell]);
  if (!booking || onItsPage) return null;
  const ok = booking.status === 'confirmed';
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <div role="status" className="fixed inset-x-0 top-2 z-50 mx-auto flex w-[calc(100%-1.5rem)] max-w-[28.5rem] items-start gap-3 rounded-[1.25rem] bg-ink p-3 pl-4 text-ink-foreground shadow-float sun:border-2 sun:border-foreground">
      <Icon size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-bold">{tr(ok ? 'notice.tour.confirmed' : 'notice.tour.declined', { date: formatDate(lang, booking.date) })}</p>
        <Link to={path} onClick={() => tell(booking.id, booking.status)} className="inline-flex min-h-11 items-center font-extrabold text-ink-foreground underline underline-offset-4">{tr('notice.tour.open')}</Link>
      </div>
      <button type="button" aria-label={tr('notice.close')} onClick={() => tell(booking.id, booking.status)}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/10">
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
