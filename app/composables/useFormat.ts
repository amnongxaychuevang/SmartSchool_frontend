import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// Every date and time is shown on the school's clock, whatever the viewer's device zone.
const SCHOOL_TIME_ZONE = 'Asia/Vientiane';

type DateInput = string | number | Date | null | undefined;

const toDate = (value: DateInput) => {
  if (value === null || value === undefined || value === '') return null;
  // "YYYY-MM-DD" is a calendar date, not an instant: pin it to noon UTC so it
  // lands on the same day in Vientiane.
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00Z`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Some browsers (e.g. desktop Chrome) ship without Lao date data and silently fall
// back to English, so long Lao dates are built from these names when needed.
const LAO_WEEKDAYS = ['ວັນອາທິດ', 'ວັນຈັນ', 'ວັນອັງຄານ', 'ວັນພຸດ', 'ວັນພະຫັດ', 'ວັນສຸກ', 'ວັນເສົາ'];
const LAO_MONTHS = ['ມັງກອນ', 'ກຸມພາ', 'ມີນາ', 'ເມສາ', 'ພຶດສະພາ', 'ມິຖຸນາ', 'ກໍລະກົດ', 'ສິງຫາ', 'ກັນຍາ', 'ຕຸລາ', 'ພະຈິກ', 'ທັນວາ'];
let laoIntlSupported: boolean | null = null;
const hasLaoIntl = () => {
  if (laoIntlSupported === null) {
    laoIntlSupported = new Intl.DateTimeFormat('lo-LA').resolvedOptions().locale.startsWith('lo');
  }
  return laoIntlSupported;
};

// Short names as ICU prints them for lo-LA ("24 ກ.ຍ. 2026", weekday "ພະຫັດ").
const LAO_MONTHS_SHORT = ['ມ.ກ.', 'ກ.ພ.', 'ມ.ນ.', 'ມ.ສ.', 'ພ.ພ.', 'ມິ.ຖ.', 'ກ.ລ.', 'ສ.ຫ.', 'ກ.ຍ.', 'ຕ.ລ.', 'ພ.ຈ.', 'ທ.ວ.'];
const LAO_WEEKDAYS_SHORT = ['ອາທິດ', 'ຈັນ', 'ອັງຄານ', 'ພຸດ', 'ພະຫັດ', 'ສຸກ', 'ເສົາ'];

/** Calendar parts of `date` on the school's clock. */
function schoolParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SCHOOL_TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    year: get('year'),
    month: Number(get('month')) - 1,
    day: get('day'),
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')),
    time: `${get('hour')}:${get('minute')}`,
    // timeStyle 'short' in lo-LA has no leading zero on the hour ("8:00")
    timeShort: `${Number(get('hour'))}:${get('minute')}`,
  };
}

export type LaoDateStyle = 'date' | 'dateFull' | 'dateTime' | 'dateTimeShort' | 'weekdayShort' | 'dateLong';

/** Lao dates matching ICU's lo-LA output, for browsers that lack Lao date data. */
export function laoDate(date: Date, style: LaoDateStyle): string {
  const p = schoolParts(date);
  const short = `${p.day} ${LAO_MONTHS_SHORT[p.month]}`;
  switch (style) {
    case 'date': return `${short} ${p.year}`;
    case 'dateFull': return `${p.day} ${LAO_MONTHS[p.month]} ${p.year}`;
    case 'dateTime': return `${short} ${p.year}, ${p.timeShort}`;
    case 'dateTimeShort': return `${short}, ${p.time}`;
    case 'weekdayShort': return LAO_WEEKDAYS_SHORT[p.weekday]!;
    case 'dateLong': return `${LAO_WEEKDAYS[p.weekday]}, ${p.day} ${LAO_MONTHS[p.month]} ${p.year}`;
  }
}

/** "ວັນອັງຄານ, 1 ທັນວາ 2026" on the school's calendar. */
export const laoLongDate = (date: Date) => laoDate(date, 'dateLong');

/**
 * Locale-aware formatting for dates, times, numbers and Lao kip.
 * Dates follow the UI language (Lao month names in Lao); numbers use comma
 * grouping in both languages, matching the design system ("₭ 450,000").
 */
export function useFormat() {
  const { locale, t } = useI18n();
  const dateLocale = computed(() => (locale.value === 'lo' ? 'lo-LA' : 'en-GB'));

  const fmt = (value: DateInput, options: Intl.DateTimeFormatOptions) => {
    const date = toDate(value);
    return date ? new Intl.DateTimeFormat(dateLocale.value, { timeZone: SCHOOL_TIME_ZONE, ...options }).format(date) : '—';
  };

  // Lao text even when the browser has no Lao date data; otherwise Intl as usual.
  const styled = (value: DateInput, style: LaoDateStyle, options: Intl.DateTimeFormatOptions) => {
    if (locale.value === 'lo' && !hasLaoIntl()) {
      const date = toDate(value);
      return date ? laoDate(date, style) : '—';
    }
    return fmt(value, options);
  };

  const number = (value: number | string | null | undefined, maximumFractionDigits = 0) => {
    if (value === null || value === undefined || value === '') return '—';
    const n = Number(value);
    return Number.isFinite(n) ? new Intl.NumberFormat('en-US', { maximumFractionDigits }).format(n) : '—';
  };

  return {
    /** 24 ກ.ຍ. 2026 / 24 Sept 2026 */
    date: (value: DateInput) => styled(value, 'date', { dateStyle: 'medium' }),
    /** 24 ກັນຍາ 2026 / 24 September 2026 — month written out */
    dateFull: (value: DateInput) => styled(value, 'dateFull', { day: 'numeric', month: 'long', year: 'numeric' }),
    /** 24 ກ.ຍ. 2026, 14:15 */
    dateTime: (value: DateInput) => styled(value, 'dateTime', { dateStyle: 'medium', timeStyle: 'short' }),
    /** 24 ກ.ຍ., 14:15 — compact, for narrow lists */
    dateTimeShort: (value: DateInput) => styled(value, 'dateTimeShort', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    /** 14:15 */
    time: (value: DateInput) => fmt(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    /** 14:15:08 */
    timeWithSeconds: (value: DateInput) => fmt(value, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }),
    /** ວັນອັງຄານ, 1 ທັນວາ 2026 / Tuesday 1 December 2026 */
    dateLong: (value: DateInput) => styled(value, 'dateLong', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    /** ທັນວາ 2026 / December 2026 — a "YYYY-MM" month or any date */
    monthYear: (value: DateInput) => {
      const date = toDate(typeof value === 'string' && /^\d{4}-\d{2}$/.test(value) ? `${value}-15` : value);
      if (!date) return '—';
      if (locale.value === 'lo' && !hasLaoIntl()) {
        const p = schoolParts(date);
        return `${LAO_MONTHS[p.month]} ${p.year}`;
      }
      return fmt(date, { month: 'long', year: 'numeric' });
    },
    /** Day, short month and year apart, for a date block: { day: '8', month: 'ທ.ວ.', year: '2026' } */
    dateParts: (value: DateInput) => {
      const date = toDate(value);
      if (!date) return null;
      const p = schoolParts(date);
      const month = locale.value === 'lo' && !hasLaoIntl() ? LAO_MONTHS_SHORT[p.month]! : fmt(date, { month: 'short' });
      return { day: String(Number(p.day)), month, year: p.year };
    },
    /** ພະຫັດ / Thu */
    weekdayShort: (value: DateInput) => styled(value, 'weekdayShort', { weekday: 'short' }),
    /** 12 ນາທີ / 2 ຊົ່ວໂມງ 5 ນາທີ (a duration in whole minutes) */
    minutes: (value: number | null | undefined) => {
      if (value === null || value === undefined) return '—';
      const h = Math.floor(value / 60);
      const m = value % 60;
      if (!h) return t('duration.minutes', { n: m });
      return m ? t('duration.hours_minutes', { h, m }) : t('duration.hours', { h });
    },
    /** 1,520,000 */
    number,
    /** ₭ 1,520,000 */
    kip: (value: number | string | null | undefined) => (number(value) === '—' ? '—' : `₭ ${number(value)}`),
    /** 94.2% */
    percent: (value: number | null | undefined, digits = 1) =>
      value === null || value === undefined ? '—' : `${number(value, digits)}%`,
  };
}
