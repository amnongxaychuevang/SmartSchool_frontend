// Today's date on the school's clock (Asia/Vientiane) as "YYYY-MM-DD" — the
// same calendar the backend uses for daily attendance, whatever the device zone.
export function schoolToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Vientiane', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Share of attended days (present or late) among recorded days, in percent with one decimal; null when nothing is recorded. */
export function attendanceRate(records: { status: string }[]): number | null {
  if (!records.length) return null;
  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  return Math.round((attended / records.length) * 1000) / 10;
}

/** The hour (0–23) on the school's clock (Asia/Vientiane). */
export function schoolHour(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Vientiane', hour: '2-digit', hourCycle: 'h23' }).format(now));
}

/** Part of the day for a greeting: morning 05–11, afternoon 12–16, evening otherwise. */
export function dayPart(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * Weekday (0 = Sunday, as schedules store it) and "HH:MM" on the school's clock
 * (Asia/Vientiane): which lesson is on now, whatever the device's time zone.
 */
export function schoolClock(now: Date = new Date()): { dayOfWeek: number; time: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Vientiane', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const dayOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { dayOfWeek, time: `${get('hour')}:${get('minute')}` };
}
