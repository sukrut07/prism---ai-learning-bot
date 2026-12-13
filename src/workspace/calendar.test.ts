import { describe, expect, it } from 'vitest';
import { monday, series, shift } from '../features/dashboard/calendar';

describe('study calendar', () => {
  it('steps through leap days, DST changes and year boundaries by calendar date', () => {
    expect(shift('2024-03-01', -1)).toBe('2024-02-29');
    expect(shift('2026-03-08', 1)).toBe('2026-03-09');
    expect(monday('2027-01-03')).toBe('2026-12-28');
    expect(monday('2027-01-04')).toBe('2027-01-04');
  });

  it('fills missing dates and separates visits from study actions', () => {
    const days = series({
      today: '2026-12-14', tasks: [], goal: 50,
      visits: ['2026-12-14'], streak: { current: 1, best: 1 },
      days: { '2026-12-13': { attempts: 3, reviews: 2, seconds: 90, sessions: 1, completed: 2 } },
    }, 7);
    expect(days[0].day).toBe('2026-12-08');
    expect(days[5]).toMatchObject({ actions: 8, minutes: 1.5, visited: false });
    expect(days[6]).toMatchObject({ actions: 0, minutes: 0, visited: true });
  });
});
