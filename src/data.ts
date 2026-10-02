// The whole dataset. One versioned document, rewritten in full on every change
// (PLAN.md §3.2). Months are not objects — they are a prefix filter over
// `entries` (§3.5).

export type ContaData = {
  schemaVersion: 1;
  /** Empty string = "use the translated default" (src/i18n.ts). */
  activity: { name: string; unitLabel: string };
  /** ISO local date "YYYY-MM-DD" → amount. Zero is never stored. */
  entries: Record<string, number>;
  /** "YYYY-MM" → activity name at the time the month was first written (§3.4). */
  monthLabels: Record<string, string>;
};

export const SCHEMA_VERSION = 1;

export function emptyData(): ContaData {
  return {
    schemaVersion: SCHEMA_VERSION,
    activity: { name: '', unitLabel: '' },
    entries: {},
    monthLabels: {},
  };
}

// ---- dates (device-local calendar, no UTC anywhere) ----

const pad = (n: number) => String(n).padStart(2, '0');

export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthKeyOf(dateKey: string): string {
  return dateKey.slice(0, 7);
}

// ---- numbers ----

/** Two decimals is finer than anyone logs hours; it also absorbs 0.1+0.2 drift. */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Parse a user-typed amount. Accepts "." or "," as the decimal separator
 * (Italian keyboards produce ","), and nothing else: no thousands separators,
 * no signs, no exponents. Returns null when the text is not a plain amount.
 */
export function parseAmount(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? round2(n) : null;
}

// ---- writes (pure: return a new document) ----

export function setDay(data: ContaData, dateKey: string, value: number): ContaData {
  const entries = { ...data.entries };
  const v = round2(value);
  if (v <= 0) delete entries[dateKey];
  else entries[dateKey] = v;

  const month = monthKeyOf(dateKey);
  const monthLabels =
    v > 0 && !(month in data.monthLabels)
      ? { ...data.monthLabels, [month]: data.activity.name }
      : data.monthLabels;

  return { ...data, entries, monthLabels };
}

export function addToDay(data: ContaData, dateKey: string, amount: number): ContaData {
  return setDay(data, dateKey, (data.entries[dateKey] ?? 0) + amount);
}

// ---- reads ----

export type MonthStats = { total: number; activeDays: number; averagePerActiveDay: number };

export function monthStats(entries: Record<string, number>, monthKey: string): MonthStats {
  let total = 0;
  let activeDays = 0;
  for (const [date, v] of Object.entries(entries)) {
    if (date.startsWith(monthKey + '-') && v > 0) {
      total += v;
      activeDays++;
    }
  }
  total = round2(total);
  return {
    total,
    activeDays,
    averagePerActiveDay: activeDays ? round2(total / activeDays) : 0,
  };
}

// ---- loading ----

/**
 * Validate a stored document. Throws rather than repairing: a document we do
 * not understand must never be silently replaced by an empty one.
 */
export function parseStored(raw: string): ContaData {
  const doc = JSON.parse(raw);
  if (!doc || typeof doc !== 'object') throw new Error('Stored data is not an object');
  if (doc.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Unknown schemaVersion ${String(doc.schemaVersion)}`);
  }
  if (!doc.entries || typeof doc.entries !== 'object') throw new Error('Missing entries');
  for (const [k, v] of Object.entries(doc.entries)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || typeof v !== 'number' || !Number.isFinite(v)) {
      throw new Error(`Bad entry ${k}`);
    }
  }
  const base = emptyData();
  const activity = { ...base.activity, ...doc.activity };
  // Builds before i18n stored English defaults; read them as "default" so they
  // translate. Only ever written to test installs.
  if (activity.name === 'Hours' && activity.unitLabel === 'hours') {
    activity.name = '';
    activity.unitLabel = '';
  }
  const monthLabels: Record<string, string> = { ...(doc.monthLabels ?? {}) };
  for (const k of Object.keys(monthLabels)) if (monthLabels[k] === 'Hours') monthLabels[k] = '';
  return {
    schemaVersion: SCHEMA_VERSION,
    activity,
    entries: doc.entries,
    monthLabels,
  };
}
