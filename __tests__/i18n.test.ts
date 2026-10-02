import { dictionaries, makeI18n, pickLocale } from '../src/i18n';

const loc = (languageTag: string) => ({ languageTag, languageCode: languageTag.split('-')[0] });

describe('pickLocale', () => {
  it('takes the first supported language in preference order, keeping the region', () => {
    expect(pickLocale([loc('de-DE'), loc('it-IT'), loc('es-US')])).toEqual({ lang: 'it', tag: 'it-IT' });
    expect(pickLocale([loc('es-US')])).toEqual({ lang: 'es', tag: 'es-US' });
  });

  it('falls back to English', () => {
    expect(pickLocale([loc('de-DE')])).toEqual({ lang: 'en', tag: 'en' });
    expect(pickLocale([])).toEqual({ lang: 'en', tag: 'en' });
  });
});

describe('dictionaries', () => {
  it('every language has every key, and no empty strings', () => {
    const keys = Object.keys(dictionaries.en).sort();
    for (const [lang, dict] of Object.entries(dictionaries)) {
      expect([lang, Object.keys(dict).sort()]).toEqual([lang, keys]);
      for (const [k, v] of Object.entries(dict)) {
        if (typeof v === 'string') expect([lang, k, v.length > 0]).toEqual([lang, k, true]);
      }
    }
  });
});

describe('makeI18n', () => {
  it('formats numbers with the locale decimal separator', () => {
    expect(makeI18n('it', 'it-IT').num(2.5)).toBe('2,5');
    expect(makeI18n('en', 'en').num(2.5)).toBe('2.5');
  });

  it('capitalises month titles', () => {
    expect(makeI18n('it', 'it-IT').monthTitle('2026-10')).toBe('Ottobre 2026');
  });
});
