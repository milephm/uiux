import type { AdminCorrection } from '../../shared/api';

/** How long ago, as the back office says it: "30 phút", "1 giờ 15", "26 giờ", "3 ngày". */
export function ageText(from: string, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - Date.parse(from)) / 60_000));
  if (minutes < 60) return `${String(minutes)} phút`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (minutes < 180) return rest > 0 ? `${String(hours)} giờ ${String(rest)}` : `${String(hours)} giờ`;
  if (minutes < 48 * 60) return `${String(hours)} giờ`;
  return `${String(Math.floor(hours / 24))} ngày`;
}

/** The editor that fixes what the correction is about: its dish, else its stall. */
export function editorOf(c: AdminCorrection): string {
  const q = `?correction=${encodeURIComponent(c.id)}`;
  return c.dishId ? `/admin/dishes/${encodeURIComponent(c.dishId)}${q}` : `/admin/stalls/${encodeURIComponent(c.stallId)}${q}`;
}
