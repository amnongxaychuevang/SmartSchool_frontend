import { describe, it, expect } from 'vitest';
import { laoDate, laoLongDate } from './useFormat';

describe('laoLongDate', () => {
  it('builds the Lao long date on the school calendar', () => {
    // 2026-12-01 10:25 Vientiane
    expect(laoLongDate(new Date('2026-12-01T03:25:00Z'))).toBe('ວັນອັງຄານ, 1 ທັນວາ 2026');
  });

  it('uses Vientiane time, not UTC, near midnight', () => {
    // 2026-11-30 18:30 UTC is already Tuesday 1 December 01:30 in Vientiane.
    expect(laoLongDate(new Date('2026-11-30T18:30:00Z'))).toBe('ວັນອັງຄານ, 1 ທັນວາ 2026');
  });
});

describe('laoDate matches ICU lo-LA', () => {
  const icu = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('lo-LA', { timeZone: 'Asia/Vientiane', ...options }).format(date);
  // Node ships full ICU, so its Lao output is the reference the fallback must equal.
  const dates = ['2026-01-05T01:00:00Z', '2026-06-15T09:30:00Z', '2026-09-24T07:15:08Z', '2026-12-31T16:59:00Z'].map((d) => new Date(d));

  it.each(dates)('%s', (date) => {
    expect(laoDate(date, 'date')).toBe(icu(date, { dateStyle: 'medium' }));
    expect(laoDate(date, 'dateTime')).toBe(icu(date, { dateStyle: 'medium', timeStyle: 'short' }));
    expect(laoDate(date, 'dateTimeShort')).toBe(icu(date, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    expect(laoDate(date, 'weekdayShort')).toBe(icu(date, { weekday: 'short' }));
    expect(laoDate(date, 'dateLong')).toBe(icu(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  });
});
