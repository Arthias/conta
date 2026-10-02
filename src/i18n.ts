import { useLocales } from 'expo-localization';
import { useMemo } from 'react';

// English is the reference; every other language must have exactly its keys,
// which the `Strings` type enforces at compile time. To add a language: add a
// dictionary below, add it to `dictionaries`, and add its code to
// `supportedLocales` in app.json (that powers Android's per-app language
// setting).

const en = {
  defaultUnit: 'hours',
  todayIs: (day: string) => `Today: ${day}`,
  total: 'Total',
  edit: 'Edit',
  add: 'Add',
  save: 'Save',
  clear: 'Clear',
  cancel: 'Cancel',
  activeDays: (n: number, avg: string, unit: string) =>
    `${n} active ${n === 1 ? 'day' : 'days'} · ${avg} ${unit} per active day`,
  amountToAdd: (unit: string) => `${unit} to add to today`,
  invalidAmount: 'Enter a number, like 2.5',
  added: (amount: string) => `Added ${amount}`,
  undo: 'Undo',
  pullForPastMonths: 'Pull down for past months',
  pastMonths: 'Past months',
  back: 'Back',
  noEntry: '—',
  pastMonthTitle: 'Edit a past month?',
  pastMonthBody: (month: string) => `This day is in ${month}. Edit it anyway?`,
  notSavedTitle: 'Not saved',
  notSavedBody: (error: string) => `Could not save: ${error}`,
  loadErrorTitle: 'Could not read saved data',
  loadErrorBody: 'Nothing has been changed. Do not use the app until this is fixed.',
};

export type Strings = typeof en;

const it: Strings = {
  defaultUnit: 'ore',
  todayIs: (day) => `Oggi: ${day}`,
  total: 'Totale',
  edit: 'Modifica',
  add: 'Aggiungi',
  save: 'Salva',
  clear: 'Azzera',
  cancel: 'Annulla',
  activeDays: (n, avg, unit) =>
    `${n} ${n === 1 ? 'giorno attivo' : 'giorni attivi'} · ${avg} ${unit} per giorno attivo`,
  amountToAdd: (unit) => `${unit} da aggiungere a oggi`,
  invalidAmount: 'Inserisci un numero, ad esempio 2,5',
  added: (amount) => `Aggiunto ${amount}`,
  undo: 'Annulla',
  pullForPastMonths: 'Scorri in basso per i mesi passati',
  pastMonths: 'Mesi passati',
  back: 'Indietro',
  noEntry: '—',
  pastMonthTitle: 'Modificare un mese passato?',
  pastMonthBody: (month) => `Questo giorno è in ${month}. Modificarlo comunque?`,
  notSavedTitle: 'Non salvato',
  notSavedBody: (error) => `Impossibile salvare: ${error}`,
  loadErrorTitle: 'Impossibile leggere i dati salvati',
  loadErrorBody: "Non è stato modificato nulla. Non usare l'app finché non è risolto.",
};

const es: Strings = {
  defaultUnit: 'horas',
  todayIs: (day) => `Hoy: ${day}`,
  total: 'Total',
  edit: 'Editar',
  add: 'Agregar',
  save: 'Guardar',
  clear: 'Borrar',
  cancel: 'Cancelar',
  activeDays: (n, avg, unit) =>
    `${n} ${n === 1 ? 'día activo' : 'días activos'} · ${avg} ${unit} por día activo`,
  amountToAdd: (unit) => `${unit} para agregar a hoy`,
  invalidAmount: 'Ingresa un número, por ejemplo 2,5',
  added: (amount) => `Agregado ${amount}`,
  undo: 'Deshacer',
  pullForPastMonths: 'Desliza hacia abajo para ver meses anteriores',
  pastMonths: 'Meses anteriores',
  back: 'Atrás',
  noEntry: '—',
  pastMonthTitle: '¿Editar un mes pasado?',
  pastMonthBody: (month) => `Este día es de ${month}. ¿Editarlo de todos modos?`,
  notSavedTitle: 'No guardado',
  notSavedBody: (error) => `No se pudo guardar: ${error}`,
  loadErrorTitle: 'No se pudieron leer los datos guardados',
  loadErrorBody: 'No se cambió nada. No uses la app hasta que se resuelva.',
};

export const dictionaries: Record<string, Strings> = { en, it, es };

/**
 * First device locale we have strings for, in the user's preference order;
 * English otherwise. Returns the full tag (e.g. "es-US") so dates and numbers
 * keep the regional format.
 */
export function pickLocale(
  locales: { languageCode: string | null; languageTag: string }[],
): { lang: string; tag: string } {
  for (const l of locales) {
    if (l.languageCode && l.languageCode in dictionaries) {
      return { lang: l.languageCode, tag: l.languageTag };
    }
  }
  return { lang: 'en', tag: 'en' };
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

export type I18n = {
  t: Strings;
  num: (n: number) => string;
  /** "October 2026" */
  monthTitle: (monthKey: string) => string;
  /** "October" — used under a year header */
  monthName: (monthKey: string) => string;
  /** "Friday 2" — used under a month header */
  dayLabel: (dateKey: string) => string;
  /** "Friday, October 2, 2026" — used where there is no header */
  longDate: (dateKey: string) => string;
};

export function makeI18n(lang: string, tag: string): I18n {
  const t = dictionaries[lang] ?? en;
  const nf = new Intl.NumberFormat(tag, { maximumFractionDigits: 2 });
  const fromKey = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d ?? 1);
  };
  return {
    t,
    num: (n) => nf.format(n),
    monthTitle: (k) =>
      capitalize(fromKey(k).toLocaleDateString(tag, { month: 'long', year: 'numeric' })),
    monthName: (k) => capitalize(fromKey(k).toLocaleDateString(tag, { month: 'long' })),
    dayLabel: (k) =>
      capitalize(fromKey(k).toLocaleDateString(tag, { weekday: 'long', day: 'numeric' })),
    longDate: (k) =>
      capitalize(
        fromKey(k).toLocaleDateString(tag, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      ),
  };
}

/** Re-evaluates when the device or per-app language changes. */
export function useI18n(): I18n {
  const locales = useLocales();
  const { lang, tag } = pickLocale(locales);
  return useMemo(() => makeI18n(lang, tag), [lang, tag]);
}
