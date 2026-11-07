/**
 * Tarihler depoda "YYYY-AA-GG" (ISO gün) olarak tutulur, ekranda "GG.AA.YYYY" gösterilir.
 * Zaman damgaları (oluşturulma vb.) tam ISO metni olarak tutulur.
 */

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayIso(): string {
  return toIsoDay(new Date());
}

export function fromIsoDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = fromIsoDay(iso);
  d.setDate(d.getDate() + days);
  return toIsoDay(d);
}

/** "GG.AA.YYYY" metnini ISO güne çevirir; geçersizse null. */
export function parseTrDate(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m.map(Number);
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return toIsoDay(date);
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function formatDayLong(iso: string): string {
  return fromIsoDay(iso).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatDateTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  return `${formatDay(toIsoDay(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Verilen günün içinde bulunduğu haftanın pazartesisi. */
export function weekStart(iso: string): string {
  const day = fromIsoDay(iso).getDay(); // 0 = pazar
  return addDays(iso, day === 0 ? -6 : 1 - day);
}

export function weekDays(iso: string): string[] {
  const start = weekStart(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function nowIso(): string {
  return new Date().toISOString();
}
