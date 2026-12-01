import { describe, it, expect } from 'vitest';
import { laoLongDate } from './useFormat';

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
