import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { platePhoto } from '../../domain/catalog';
import { SUBSTANCES, inOrder } from '../../domain/substances';
import { seatsLeft, tourDates, tourTotal, validateTourBooking } from '../../domain/tour';
import type { TourConfig } from '../../domain/tour';
import { DIET_NOTE_MAX, type BookingField } from '../../domain/booking';
import type { Lang, Profile, Stall } from '../../domain/types';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { ApiFailure, sendBooking } from '../../api/client';
import { useBookingCache, useBookingSync } from '../../state/bookingSync';
import { toUsd } from '../../domain/stallFacts';
import { useDishes, useStalls, useTour, useTourTaken, useUsdRate } from '../../state/catalog';
import { useMyBookings, useProfile, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { useOnline } from '../../state/useOnline';
import { useTourDraft } from '../../state/useTourDraft';
import { useOutbox } from '../../state/outbox';
import { OutboxRow } from './OutboxRow';
import { DishArt } from '../../ui/DishArt';
import { formatDate, formatVnd, peopleKey } from '../../ui/format';
import { Photo } from '../../ui/Photo';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { Stepper } from '../../ui/Stepper';
import { StatusChip } from './TourRequestPage';

const FIELD = 'outline-sun min-h-12 w-full rounded-[1rem] border-2 border-border bg-band px-3 text-base font-normal text-foreground aria-invalid:border-primary';
const PRESET_EN = { vegetarian: 'Vegetarian', vegan: 'Vegan', no_pork: 'No pork' } as const;

/** "Ms. Hoa" / "Mr. Hoa" for English readers, "Cô Hoa" for Vietnamese ones; just the name for a term that fits neither. */
function guideName(tour: TourConfig, lang: Lang): string {
  const { name, term } = tour.guide;
  if (lang === 'vi') return `${term.charAt(0).toLocaleUpperCase('vi')}${term.slice(1)} ${name}`;
  if (term === 'cô' || term === 'chị' || term === 'bà') return `Ms. ${name}`;
  if (term === 'chú' || term === 'anh') return `Mr. ${name}`;
  return name;
}

/** What the guide should know about the visitor's diet, in English: "Vegetarian. Avoids: meat, fish sauce. Allergic to: peanut." */
function profileNote(profile: Profile): string {
  const parts: string[] = [];
  // The allergy goes first: it is the line that must never be cut off or missed.
  const allergies = [...inOrder(profile.allergies).map((s) => SUBSTANCES[s].en), ...(profile.otherAllergies ?? [])];
  if (allergies.length > 0) parts.push(`Allergic to: ${allergies.join(', ')}`);
  if (profile.preset !== undefined) parts.push(PRESET_EN[profile.preset]);
  const avoid = [...inOrder(profile.avoid).map((s) => SUBSTANCES[s].en), ...(profile.otherAvoid ?? [])];
  if (avoid.length > 0) parts.push(`Avoids: ${avoid.join(', ')}`);
  return parts.map((p) => `${p}.`).join(' ');
}

/** One round picture of a stall: its own photo, or a dish's, or the drawing. */
function StopPhoto({ stall, className }: { stall: Stall; className: string }) {
  const dishes = useDishes().filter((d) => d.stallId === stall.id);
  return <Photo photo={platePhoto(stall, dishes)} alt="" size="thumb" fallback={<DishArt art={stall.art} />} className={className} />;
}

export default function TourPage() {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const navigate = useNavigate();
  const now = useNow();
  const online = useOnline();
  const tour = useTour();
  const rate = useUsdRate();
  const taken = useTourTaken();
  const stalls = useStalls();
  const profile = useProfile((s) => s.profile);
  const ids = useMyBookings((s) => s.ids);
  const cached = useBookingCache((s) => s.byId);
  useBookingSync(ids);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<TKey | null>(null);
  const [queued, setQueued] = useState(false);
  const outbox = useOutbox((s) => s.items);
  const formRef = useRef<HTMLFormElement>(null);

  const dates = tourDates(tour, now);
  const { date, groupSize, contactName, contact, dietNote } = useTourDraft((s) => s.draft);
  const patch = useTourDraft((s) => s.patch);
  const open = (d: string) => seatsLeft(tour, taken, d) >= tour.minGroup;
  // A saved date that is no longer offered, or now full, falls back to the first open day, so a chip is always chosen.
  const chosen = dates.includes(date) && open(date) ? date : (dates.find(open) ?? dates[0] ?? '');
  const profileText = profileNote(profile);
  // The group can be no bigger than the places left on the chosen date.
  const most = Math.max(tour.minGroup, Math.min(tour.maxGroup, seatsLeft(tour, taken, chosen)));
  const people = Math.min(most, Math.max(tour.minGroup, groupSize));
  const total = tourTotal(tour, people);
  const [errors, setErrors] = useState<Partial<Record<BookingField, string>>>({});

  const stops = tour.stops.flatMap((s) => {
    const stall = stalls.find((x) => x.id === s.stallId);
    return stall ? [{ stall, note: s.note[lang] }] : [];
  });
  const who = guideName(tour, lang);

  // After a failed submit, move focus to the first invalid field.
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
  }, [errors]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const diet = [profileText, dietNote.trim()].filter(Boolean).join(' ');
    const found = validateTourBooking({ date: chosen, slot: tour.startTime, groupSize: people, contactName, contact, dietNote: diet }, now, tour, taken);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const input = { date: chosen, slot: tour.startTime, groupSize: people, contactName, contact, dietNote: diet };
    // No connection: keep the request on the phone; it goes out by itself when the phone is back online.
    const queue = () => {
      if (!useOutbox.getState().add({ kind: 'booking', input })) { setFailure('outbox.full'); return; }
      useTourDraft.getState().clear();
      setQueued(true);
    };
    setFailure(null);
    setQueued(false);
    if (!online) { queue(); return; }
    setBusy(true);
    try {
      const booking = await sendBooking(input);
      useBookingCache.getState().put(booking);
      useMyBookings.getState().add(booking.id);
      useTourDraft.getState().clear();
      navigate(`/tour/requests/${booking.id}`);
    } catch (err) {
      // Someone else took the last places meanwhile: say it on the date, where the visitor can fix it.
      if (err instanceof ApiFailure && err.code === 'full') { setErrors({ date: 'err.full' }); return; }
      if (err instanceof ApiFailure && err.code === 'network' && err.status === 0) { queue(); return; }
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
  const waiting = outbox.filter((x) => x.kind === 'booking');
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const dayFormat = (ymd: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' }).format(new Date(`${ymd}T00:00:00Z`));
  const weekday = (ymd: string) => dayFormat(ymd, { weekday: 'short' });
  // Each chip names its month too, so "Sun 29" then "Tue 1" does not read as going back in time.
  const month = (ymd: string) => dayFormat(ymd, { month: 'short' });
  const chipName = (ymd: string) => (lang === 'vi'
    ? `${weekday(ymd)} ${String(Number(ymd.slice(8)))}/${String(Number(ymd.slice(5, 7)))}`
    : `${weekday(ymd)} ${String(Number(ymd.slice(8)))} ${month(ymd)}`);
  // "1,800,000₫" (en) or "1.800.000₫" (vi): grouped digits are easier to read than "1800000".
  const thousands = (k: number) => formatVnd(k, locale);
  const totalText = thousands(total);
  const totalUsd = `$${String(Math.round(toUsd(total, rate)))}`;
  const stats: { big: string; small: string }[] = [
    { big: tr('tour.stat.hours', { n: tour.hours }), small: tr('tour.stat.start', { t: tour.startTime }) },
    ...(stops.length > 0 ? [{ big: tr('tour.stat.stalls', { n: stops.length }), small: tr('tour.stat.family') }] : []),
    { big: `${String(tour.minGroup)}–${String(tour.maxGroup)}`, small: tr('tour.stat.people') },
    { big: thousands(tour.price), small: tr(tour.pricePer === 'group' ? 'tour.stat.priceGroup' : 'tour.stat.price') },
  ];

  return (
    <main className="pb-bottom flex flex-col gap-5">
      {/* The tour as a picture first: what it is, who leads it, a few of its stops. */}
      <header className="relative flex min-h-[19rem] overflow-hidden rounded-b-[2.5rem] bg-primary text-primary-foreground sun:bg-background sun:text-foreground">
        <svg aria-hidden="true" viewBox="0 0 390 300" preserveAspectRatio="none" className="absolute inset-0 size-full text-pop sun:hidden">
          <path d="M-20 280 C 70 170, 150 320, 240 210 S 360 150, 420 200" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <ScreenHeader back overPhoto />
        {/* The plates keep to their own column on the right, so they never cover the words, at any width or text size. */}
        <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[38%] sun:hidden">
          {stops.slice(0, 3).map(({ stall }, i) => (
            <StopPhoto key={stall.id} stall={stall}
              className={['plate absolute top-8 -right-10 size-40 border-4', 'plate absolute top-48 right-8 size-20 border-4', 'plate absolute top-[10.5rem] right-0 size-14 border-4'][i] ?? ''} />
          ))}
        </div>
        <div className="relative z-10 mt-auto flex w-[62%] flex-col gap-2 pt-16 pb-14 pl-5">
          <span className="text-xs font-extrabold tracking-wider text-pop uppercase sun:text-foreground">{tr('tour.eyebrow')}</span>
          <h1 className="text-[2rem] leading-[1.05] font-black tracking-tight hyphens-auto [overflow-wrap:anywhere]">{tour.title[lang]}</h1>
          <p className="text-sm leading-5">{tr('tour.led', { who })}</p>
        </div>
      </header>

      <div className="-mt-14 flex flex-col gap-5 px-4">
        <ul className="outline-sun relative z-10 m-0 flex list-none justify-around rounded-[1.75rem] bg-card p-0 py-2 shadow-float">
          {stats.map((s) => (
            <li key={s.big} className="flex flex-col items-center px-2 py-3 text-center">
              <span className="text-xl leading-6 font-black">{s.big}</span>
              <span className="text-xs leading-4 font-semibold text-muted-foreground">{s.small}</span>
            </li>
          ))}
        </ul>

        {stops.length > 0 && (
          <section aria-labelledby="tour-route">
            <h2 id="tour-route" className="mb-3 text-xl leading-6 font-black tracking-tight">{tr('tour.route')}</h2>
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {stops.map(({ stall, note }, i) => (
                <li key={stall.id} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pop text-base font-black text-pop-foreground" aria-hidden="true">{i + 1}</span>
                  <StopPhoto stall={stall} className="size-14 shrink-0 rounded-full" />
                  <span className="flex min-w-0 flex-col">
                    <Link to={`/stall/${stall.id}`} lang="vi" className="text-base leading-5 font-extrabold text-foreground no-underline">{stall.name}</Link>
                    <span className="text-sm leading-5 text-muted-foreground">{note}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {(mine.length > 0 || waiting.length > 0) && (
          <section aria-labelledby="tour-mine">
            <h2 id="tour-mine" className="mb-2 text-lg leading-6 font-extrabold tracking-tight">{tr('tour.mine')}</h2>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {waiting.map((item) => <li key={item.id}><OutboxRow item={item} /></li>)}
              {mine.map((b) => (
                <li key={b.id}>
                  <Link className="outline-sun flex min-h-11 flex-col items-start gap-2 rounded-[1.5rem] bg-band p-4 font-medium text-foreground no-underline" to={`/tour/requests/${b.id}`}>
                    <span>{formatDate(lang, b.date)} · {b.slot} · {tr(peopleKey(b.groupSize), { n: b.groupSize })}</span>
                    <StatusChip status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <form ref={formRef} className="flex flex-col gap-5" noValidate onSubmit={(e) => { void submit(e); }}>
          <fieldset className="m-0 min-w-0 border-0 p-0" {...(errors.date === undefined ? {} : { 'data-invalid': 'true', 'aria-describedby': 'tour-err-date' })}>
            <legend className="mb-3 p-0 text-xl leading-6 font-black tracking-tight">{tr('tour.requestDate')}</legend>
            <div role="radiogroup" aria-label={tr('tour.requestDate')} className="grid grid-cols-4 gap-2">
              {dates.map((d) => {
                const left = seatsLeft(tour, taken, d);
                const full = left < tour.minGroup;
                // Only a nearly full date says how many places are left; a full one cannot be picked.
                const note = full ? tr('tour.full') : left < tour.maxGroup ? tr('tour.left', { n: left }) : '';
                return (
                  <button key={d} type="button" role="radio" aria-checked={chosen === d} aria-disabled={full}
                    aria-label={[chipName(d), note].filter(Boolean).join(', ')}
                    onClick={() => { if (!full) patch({ date: d }); }}
                    className="outline-sun flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-[1.25rem] border-2 border-border bg-card px-1 py-2 aria-checked:border-ink aria-checked:bg-pop aria-checked:text-pop-foreground aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:text-muted-foreground">
                    <span className="text-xs leading-4 font-bold" aria-hidden="true">{weekday(d)}</span>
                    <span className={`text-xl leading-6 font-black ${full ? 'line-through' : ''}`} aria-hidden="true">{Number(d.slice(8))}</span>
                    <span className="text-xs leading-4 font-semibold" aria-hidden="true">{month(d)}</span>
                    {note !== '' && <span className="text-[0.6875rem] leading-4 font-bold" aria-hidden="true">{note}</span>}
                  </button>
                );
              })}
            </div>
            {errorText('date')}
          </fieldset>

          <div className="flex items-center justify-between gap-3 rounded-[1.25rem] bg-band p-2 pl-4">
            <span className="text-base font-extrabold">{tr('tour.people')}</span>
            <Stepper value={people} min={tour.minGroup} max={most} onChange={(v) => patch({ groupSize: v })} label={tr('tour.groupLabel')} />
          </div>
          {/* Why the group has limits, and that someone alone is welcome (or what to do when the tour needs more people). */}
          <p className="-mt-3 text-sm leading-5 text-muted-foreground">
            {tour.minGroup <= 1 ? tr('tour.groupWhy.solo', { max: tour.maxGroup }) : tr('tour.groupWhy.min', { min: tour.minGroup, max: tour.maxGroup })}
          </p>
          {errorText('groupSize')}

          <div className="flex flex-col gap-1.5 text-sm font-semibold">
            <label htmlFor="tour-name">{tr('tour.contactName')}</label>
            <input id="tour-name" type="text" className={FIELD} value={contactName} onChange={(e) => patch({ contactName: e.target.value })} {...invalid('contactName')} />
            {errorText('contactName')}
          </div>
          <div className="flex flex-col gap-1.5 text-sm font-semibold">
            <label htmlFor="tour-contact">{tr('tour.contact')}</label>
            <input id="tour-contact" type="text" autoComplete="off" className={FIELD} value={contact} onChange={(e) => patch({ contact: e.target.value })} {...invalid('contact')} />
            {errorText('contact')}
          </div>
          <div className="flex flex-col gap-1.5 text-sm font-semibold">
            <label htmlFor="tour-diet">{tr('tour.diet')}</label>
            <textarea id="tour-diet" className="outline-sun w-full rounded-[1rem] border-2 border-border bg-band p-3 text-base font-normal text-foreground" rows={2} maxLength={Math.max(0, DIET_NOTE_MAX - profileText.length - 1)} value={dietNote}
              onChange={(e) => patch({ dietNote: e.target.value })} />
          </div>

          <p className="rounded-[1.25rem] bg-band p-4 text-base leading-6">
            <strong className="font-extrabold">{tr(tour.pricePer === 'group' ? 'tour.price.group' : 'tour.price.person', { price: thousands(tour.price) })}</strong>
            {' · '}{tr('tour.price.total', { total: totalText, usd: totalUsd })}
          </p>
          <p className="text-sm leading-5 text-muted-foreground">{tr('tour.small', { who })}</p>
          {!online && <p className="text-sm text-muted-foreground">{tr('outbox.offlineHint')}</p>}
          {queued && <p role="status" className="text-sm font-bold">{tr('outbox.tourQueued')}</p>}
          {failure !== null && <p role="alert" className="text-sm font-bold text-primary">{tr(failure)}</p>}
          <button type="submit" disabled={busy}
            className="outline-sun inline-flex min-h-14 w-full cursor-pointer items-center justify-between rounded-full bg-ink py-1.5 pr-1.5 pl-6 text-lg font-extrabold text-ink-foreground disabled:cursor-not-allowed disabled:opacity-40">
            {tr('tour.send.price', { price: totalText })}
            <span className="grid size-11 place-items-center rounded-full bg-pop text-pop-foreground" aria-hidden="true"><ArrowRight size={22} strokeWidth={2.8} /></span>
          </button>
        </form>
      </div>
    </main>
  );
}
