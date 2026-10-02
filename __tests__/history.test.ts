import { archiveYears, daysInMonth, monthDays } from '../src/history';

describe('daysInMonth', () => {
  it('handles month lengths and leap years', () => {
    expect(daysInMonth('2026-10')).toBe(31);
    expect(daysInMonth('2026-09')).toBe(30);
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2028-02')).toBe(29);
  });
});

describe('monthDays', () => {
  it('lists the current month up to yesterday', () => {
    expect(monthDays('2026-10', '2026-10-04')).toEqual(['2026-10-01', '2026-10-02', '2026-10-03']);
  });

  it('is empty on the 1st of the current month', () => {
    expect(monthDays('2026-10', '2026-10-01')).toEqual([]);
  });

  it('lists every day of a past month', () => {
    const days = monthDays('2026-02', '2026-10-04');
    expect(days).toHaveLength(28);
    expect(days[0]).toBe('2026-02-01');
    expect(days[27]).toBe('2026-02-28');
  });

  it('is empty for a future month', () => {
    expect(monthDays('2026-11', '2026-10-04')).toEqual([]);
  });
});

describe('archiveYears', () => {
  it('reaches back to January of last year, stops before the current month', () => {
    const years = archiveYears({}, '2026-03-10');
    expect(years.map((y) => y.year)).toEqual([2025, 2026]);
    expect(years[0].months).toHaveLength(12);
    expect(years[1].months.map((m) => m.month)).toEqual(['2026-01', '2026-02']);
  });

  it('includes older years that have entries, with month and year totals', () => {
    const years = archiveYears({ '2023-05-02': 2, '2023-05-03': 1.5, '2026-01-01': 4 }, '2026-03-10');
    expect(years.map((y) => y.year)).toEqual([2023, 2024, 2025, 2026]);
    expect(years[0].total).toBe(3.5);
    expect(years[0].months.find((m) => m.month === '2023-05')?.total).toBe(3.5);
    expect(years[3].total).toBe(4);
  });

  it('drops the current year in January, when it has no past months yet', () => {
    expect(archiveYears({}, '2026-01-15').map((y) => y.year)).toEqual([2025]);
  });

  it('does not count the current month', () => {
    const years = archiveYears({ '2026-03-01': 9 }, '2026-03-10');
    expect(years[1].total).toBe(0);
  });
});
