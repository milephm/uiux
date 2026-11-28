const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function vnParts(d: Date): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of parts.formatToParts(d)) out[p.type] = p.value;
  return out;
}

/** Vietnamese calendar date, 'YYYY-MM-DD'. */
export function vnDate(d: Date): string {
  const p = vnParts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Vietnamese wall-clock time, 'HH:mm'. */
export function vnTime(d: Date): string {
  const p = vnParts(d);
  return `${p.hour}:${p.minute}`;
}

/** Minutes since Vietnamese midnight. */
export function vnMinutes(d: Date): number {
  return hmToMinutes(vnTime(d));
}

/** Whole days from 1970-01-01 to the Vietnamese calendar date of `d`. */
export function vnEpochDay(d: Date): number {
  const [y, m, day] = vnDate(d).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, day) / 86_400_000);
}

/** After this many days a confirmation counts as old, and the app shows its date with a warning. */
export const CONFIRMATION_FRESH_DAYS = 180;

/** Whether a confirmation date ('YYYY-MM-DD', Vietnam time) is more than CONFIRMATION_FRESH_DAYS before `now`. */
export function isConfirmationOld(date: string, now: Date): boolean {
  return vnEpochDay(now) - vnEpochDay(new Date(`${date}T00:00:00+07:00`)) > CONFIRMATION_FRESH_DAYS;
}

/** 'HH:mm' to minutes since midnight. */
export function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}
