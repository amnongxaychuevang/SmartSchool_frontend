import { describe, it, expect } from 'vitest';
import { schoolToday, attendanceRate, schoolHour, dayPart, schoolClock } from './schoolDate';

describe('schoolToday', () => {
  it('uses the Vientiane calendar date, not UTC', () => {
    // 20:30 UTC is already 03:30 the next morning in Vientiane (UTC+7).
    expect(schoolToday(new Date('2026-09-24T20:30:00Z'))).toBe('2026-09-25');
    expect(schoolToday(new Date('2026-09-24T10:00:00Z'))).toBe('2026-09-24');
  });
});

describe('attendanceRate', () => {
  it('counts present and late as attended', () => {
    expect(attendanceRate([{ status: 'present' }, { status: 'late' }, { status: 'absent' }, { status: 'excused' }])).toBe(50);
  });

  it('returns null when nothing is recorded, instead of inventing a rate', () => {
    expect(attendanceRate([])).toBeNull();
  });
});

describe('greeting time', () => {
  it('reads the hour on the Vientiane clock (UTC+7)', () => {
    expect(schoolHour(new Date('2026-12-08T01:30:00Z'))).toBe(8);
    expect(schoolHour(new Date('2026-12-08T17:30:00Z'))).toBe(0);
  });
  it('splits the day into morning, afternoon and evening', () => {
    expect([4, 5, 11, 12, 16, 17, 23].map(dayPart)).toEqual(['evening', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening']);
  });
});

describe('schoolClock', () => {
  it('gives the Vientiane weekday and time (0 = Sunday)', () => {
    // Sat 2026-12-12 20:30 UTC is Sun 03:30 in Vientiane.
    expect(schoolClock(new Date('2026-12-12T20:30:00Z'))).toEqual({ dayOfWeek: 0, time: '03:30' });
    expect(schoolClock(new Date('2026-12-08T03:05:00Z'))).toEqual({ dayOfWeek: 2, time: '10:05' });
  });
});
