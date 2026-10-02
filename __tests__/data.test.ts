import {
  addToDay,
  emptyData,
  localDateKey,
  monthStats,
  parseAmount,
  parseStored,
  setDay,
} from '../src/data';

describe('parseAmount', () => {
  it.each([
    ['2.5', 2.5],
    ['2,5', 2.5],
    [' 3 ', 3],
    ['0,75', 0.75],
    ['.5', 0.5],
    [',5', 0.5],
    ['4.', 4],
    ['1.333', 1.33],
  ])('%p → %p', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each(['', ' ', 'abc', '-1', '1e3', '1.2.3', '1,2,3', '1.234,5', '2,5h', '.', ','])(
    'rejects %p',
    (input) => {
      expect(parseAmount(input)).toBeNull();
    },
  );

  it('never reads 2,5 as 25', () => {
    expect(parseAmount('2,5')).not.toBe(25);
  });
});

describe('localDateKey', () => {
  it('uses the local calendar date with zero padding', () => {
    expect(localDateKey(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 9, 31, 23, 59))).toBe('2026-10-31');
  });
});

describe('writes', () => {
  it('adds to an existing day and absorbs float drift', () => {
    let d = emptyData();
    d = addToDay(d, '2026-10-02', 0.1);
    d = addToDay(d, '2026-10-02', 0.2);
    expect(d.entries['2026-10-02']).toBe(0.3);
  });

  it('removes a day set to zero or below', () => {
    let d = addToDay(emptyData(), '2026-10-02', 2);
    d = addToDay(d, '2026-10-02', -2);
    expect('2026-10-02' in d.entries).toBe(false);
  });

  it('does not mutate its input', () => {
    const d = emptyData();
    addToDay(d, '2026-10-02', 2);
    expect(d.entries).toEqual({});
    expect(d.monthLabels).toEqual({});
  });

  it('snapshots the activity name the first time a month is written', () => {
    let d = setDay(emptyData(), '2026-10-01', 1);
    expect(d.monthLabels['2026-10']).toBe('');
    d = { ...d, activity: { ...d.activity, name: 'Lessons' } };
    d = setDay(d, '2026-10-02', 1);
    d = setDay(d, '2026-11-01', 1);
    expect(d.monthLabels).toEqual({ '2026-10': '', '2026-11': 'Lessons' });
  });
});

describe('monthStats', () => {
  const entries = {
    '2026-09-30': 9,
    '2026-10-01': 2.5,
    '2026-10-02': 4,
    '2026-10-15': 0.1,
    '2026-10-16': 0.2,
    '2026-11-01': 7,
  };

  it('totals only the given month and averages per active day', () => {
    expect(monthStats(entries, '2026-10')).toEqual({
      total: 6.8,
      activeDays: 4,
      averagePerActiveDay: 1.7,
    });
  });

  it('handles an empty month', () => {
    expect(monthStats(entries, '2026-12')).toEqual({
      total: 0,
      activeDays: 0,
      averagePerActiveDay: 0,
    });
  });
});

describe('parseStored', () => {
  it('round-trips a saved document', () => {
    const d = addToDay(emptyData(), '2026-10-02', 2.5);
    expect(parseStored(JSON.stringify(d))).toEqual(d);
  });

  it('reads pre-i18n English defaults as "use the translated default"', () => {
    const old = {
      schemaVersion: 1,
      activity: { name: 'Hours', unitLabel: 'hours' },
      entries: { '2026-10-02': 2 },
      monthLabels: { '2026-10': 'Hours' },
    };
    const d = parseStored(JSON.stringify(old));
    expect(d.activity).toEqual({ name: '', unitLabel: '' });
    expect(d.monthLabels).toEqual({ '2026-10': '' });
  });

  it('keeps a name the user chose', () => {
    const d = parseStored(
      JSON.stringify({ ...emptyData(), activity: { name: 'Lessons', unitLabel: 'lessons' } }),
    );
    expect(d.activity).toEqual({ name: 'Lessons', unitLabel: 'lessons' });
  });

  it.each([
    ['not json', '{oops'],
    ['wrong version', JSON.stringify({ ...emptyData(), schemaVersion: 2 })],
    ['bad date key', JSON.stringify({ ...emptyData(), entries: { '2026-10-2': 1 } })],
    ['non-number value', JSON.stringify({ ...emptyData(), entries: { '2026-10-02': '1' } })],
  ])('throws on %s instead of returning empty data', (_label, raw) => {
    expect(() => parseStored(raw)).toThrow();
  });
});
