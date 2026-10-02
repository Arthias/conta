import { monthKeyOf, monthStats } from './data';

const pad = (n: number) => String(n).padStart(2, '0');

export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/**
 * Every day of a month that can be shown as a row, oldest first. For the
 * current month that is the days before today (today has its own panel); a
 * future month has none.
 */
export function monthDays(monthKey: string, today: string): string[] {
  const current = monthKeyOf(today);
  if (monthKey > current) return [];
  const last = monthKey === current ? Number(today.slice(8)) - 1 : daysInMonth(monthKey);
  const out: string[] = [];
  for (let d = 1; d <= last; d++) out.push(`${monthKey}-${pad(d)}`);
  return out;
}

export type ArchiveMonth = { month: string; total: number };
export type ArchiveYear = { year: number; total: number; months: ArchiveMonth[] };

/**
 * Every month before the current one, grouped by year, oldest first. Empty
 * months are included so any of them can be filled in. Always reaches back to
 * January of last year, and further if there are older entries.
 */
export function archiveYears(entries: Record<string, number>, today: string): ArchiveYear[] {
  const current = monthKeyOf(today);
  const thisYear = Number(today.slice(0, 4));
  let firstYear = thisYear - 1;
  for (const d of Object.keys(entries)) firstYear = Math.min(firstYear, Number(d.slice(0, 4)));

  const years: ArchiveYear[] = [];
  for (let y = firstYear; y <= thisYear; y++) {
    const months: ArchiveMonth[] = [];
    for (let m = 1; m <= 12; m++) {
      const month = `${y}-${pad(m)}`;
      if (month >= current) break;
      months.push({ month, total: monthStats(entries, month).total });
    }
    if (months.length) {
      const total = Math.round(months.reduce((s, m) => s + m.total, 0) * 100) / 100;
      years.push({ year: y, total, months });
    }
  }
  return years;
}
