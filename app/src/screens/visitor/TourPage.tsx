import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { validateBooking } from '../../domain/booking';
import { vnDate } from '../../domain/time';
import type { BookingField } from '../../domain/booking';
import type { BookingRequest } from '../../domain/types';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { ApiFailure, sendBooking } from '../../api/client';
import { useBookingCache, useBookingSync } from '../../state/bookingSync';
import { useMyBookings, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { useTourDraft } from '../../state/useTourDraft';
import { Button } from '../../ui/Button';
import { formatDate, peopleKey } from '../../ui/format';
import { RadioPill } from '../../ui/RadioPill';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Stepper } from '../../ui/Stepper';
import { StatusChip } from './TourRequestPage';

const SLOTS: BookingRequest['slot'][] = ['08:30', '09:30'];
const DAY_MS = 86_400_000;

export default function TourPage() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const navigate = useNavigate();
  const now = useNow();
  const online = useOnline();
  const ids = useMyBookings((s) => s.ids);
  const cached = useBookingCache((s) => s.byId);
  useBookingSync(ids);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<TKey | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const { date, slot, groupSize, contactName, contact, dietNote } = useTourDraft((s) => s.draft);
  const patch = useTourDraft((s) => s.patch);
  const setDate = (v: string) => patch({ date: v });
  const setSlot = (v: BookingRequest['slot']) => patch({ slot: v });
  const setGroupSize = (v: number) => patch({ groupSize: v });
  const setContactName = (v: string) => patch({ contactName: v });
  const setContact = (v: string) => patch({ contact: v });
  const setDietNote = (v: string) => patch({ dietNote: v });
  const [errors, setErrors] = useState<Partial<Record<BookingField, string>>>({});

  // After a failed submit, move focus to the first invalid field.
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
  }, [errors]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateBooking({ date, slot, groupSize, contactName, contact, dietNote }, now);
    setErrors(found);
    if (Object.keys(found).length > 0 || slot === undefined) return;
    setBusy(true);
    setFailure(null);
    try {
      const booking = await sendBooking({ date, slot, groupSize, contactName, contact, dietNote });
      useBookingCache.getState().put(booking);
      useMyBookings.getState().add(booking.id);
      useTourDraft.getState().clear();
      navigate(`/tour/requests/${booking.id}`);
    } catch (err) {
      const tooMany = err instanceof ApiFailure && (err.code === 'rate_limited' || err.code === 'too_many_pending');
      setFailure(tooMany ? 'send.tooMany' : 'send.failed');
    } finally {
      setBusy(false);
    }
  };

  const invalid = (field: BookingField) => (errors[field] === undefined ? {} : {
    'aria-invalid': true as const, 'aria-describedby': `tour-err-${field}`,
  });
  const errorText = (field: BookingField) => {
    const key = errors[field];
    return key === undefined ? null : <p id={`tour-err-${field}`} className="text-sm font-bold text-primary">{tr(key as TKey)}</p>;
  };

  const mine = ids.flatMap((id) => cached[id] ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      <ScreenHeader title={tr('tour.title')} />
      <section className="flex flex-col gap-2">
        <p>{tr('tour.what')}</p>
        <p>{tr('tour.when')}</p>
        <p>{tr('tour.limits')}</p>
      </section>

      {mine.length > 0 && (
        <section aria-labelledby="tour-mine">
          <h2 id="tour-mine" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('tour.mine')}</h2>
          <ul className="flex flex-col gap-3 m-0 list-none p-0">
            {mine.map((b) => (
              <li key={b.id}>
                <Link className="outline-sun flex min-h-11 flex-col items-start gap-2 rounded-2xl bg-band p-3 font-medium text-foreground no-underline" to={`/tour/requests/${b.id}`}>
                  <span>{formatDate(lang, b.date)} · {b.slot} · {tr(peopleKey(b.groupSize), { n: b.groupSize })}</span>
                  <StatusChip status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form ref={formRef} className="flex flex-col gap-4" noValidate onSubmit={(e) => { void submit(e); }}>
        <div className="flex flex-col gap-1.5 text-sm font-semibold">
          <label htmlFor="tour-date">{tr('tour.date')}</label>
          <input id="tour-date" type="date" className="outline-sun min-h-11 w-full rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" value={date}
            min={vnDate(new Date(now.getTime() + DAY_MS))} max={vnDate(new Date(now.getTime() + 60 * DAY_MS))}
            onChange={(e) => setDate(e.target.value)} {...invalid('date')} />
          {errorText('date')}
        </div>

        <fieldset className="m-0 min-w-0 border-0 p-0" role="radiogroup" tabIndex={-1}
          {...(errors.slot === undefined ? {} : { 'data-invalid': 'true', 'aria-invalid': true, 'aria-describedby': 'tour-err-slot' })}>
          <legend className="mb-2 p-0 text-lg leading-6 font-extrabold tracking-tight">{tr('tour.slot')}</legend>
          <div className="flex flex-wrap gap-2">
            {SLOTS.map((s) => (
              <RadioPill key={s} name="tour-slot" checked={slot === s} onChange={() => setSlot(s)}>{s}</RadioPill>
            ))}
          </div>
          {errorText('slot')}
        </fieldset>

        <div className="flex flex-col gap-1.5 text-sm font-semibold">
          <span className="mb-2 p-0 text-lg leading-6 font-extrabold tracking-tight">{tr('tour.groupHeading')}</span>
          <Stepper value={groupSize} min={1} max={12} onChange={setGroupSize} label={tr('tour.groupLabel')} />
          {errorText('groupSize')}
        </div>

        <div className="flex flex-col gap-1.5 text-sm font-semibold">
          <label htmlFor="tour-name">{tr('tour.contactName')}</label>
          <input id="tour-name" type="text" className="outline-sun min-h-11 w-full rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" autoComplete="name" value={contactName}
            onChange={(e) => setContactName(e.target.value)} {...invalid('contactName')} />
          {errorText('contactName')}
        </div>

        <div className="flex flex-col gap-1.5 text-sm font-semibold">
          <label htmlFor="tour-contact">{tr('tour.contact')}</label>
          <input id="tour-contact" type="text" className="outline-sun min-h-11 w-full rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" value={contact}
            onChange={(e) => setContact(e.target.value)} {...invalid('contact')} />
          {errorText('contact')}
        </div>

        <div className="flex flex-col gap-1.5 text-sm font-semibold">
          <label htmlFor="tour-diet">{tr('tour.diet')}</label>
          <textarea id="tour-diet" className="outline-sun w-full rounded-xl border border-input bg-card p-3 text-base font-normal text-foreground" rows={3} value={dietNote}
            onChange={(e) => setDietNote(e.target.value)} />
        </div>

        {!online && <p className="text-sm text-muted-foreground">{tr('net.needed')}</p>}
        {failure !== null && <p role="alert" className="text-sm font-bold text-primary">{tr(failure)}</p>}
        <Button type="submit" disabled={!online || busy}>{tr('tour.send')}</Button>
      </form>

    </main>
  );
}
