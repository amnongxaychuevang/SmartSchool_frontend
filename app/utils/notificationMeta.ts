import type { ValueTileTone } from '../components/ValueTile.vue';

export interface NotificationItem {
  notificationId: number;
  type: string;
  titleEn?: string | null;
  titleLo?: string | null;
  messageEn: string;
  messageLo: string;
  link?: string | null;
  isRead: boolean;
  sentAt: string;
  student?: { studentId: number; fullNameEn: string; fullNameLo: string } | null;
}

// Outline icon paths (24x24, stroke), the same style as the rest of the app.
const ICON = {
  checkIn: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  checkOut: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  absence: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
  grade: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  wallet: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  fee: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z',
  behavior: 'M11.48 3.5a.56.56 0 011.04 0l2.13 5.11a.56.56 0 00.47.35l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.28 5.38a.56.56 0 01-.84.61l-4.72-2.88a.56.56 0 00-.59 0l-4.72 2.88a.56.56 0 01-.84-.6l1.28-5.39a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.47-.35l2.13-5.11z',
  bus: 'M8 17h8M6 17a2 2 0 11-4 0 2 2 0 014 0zm16 0a2 2 0 11-4 0 2 2 0 014 0zM4 17V6a2 2 0 012-2h12a2 2 0 012 2v11M4 11h16M9 4v7m6-7v7',
  book: 'M12 6.25v13m0-13C10.83 5.48 9.25 5 7.5 5S4.17 5.48 3 6.25v13C4.17 18.48 5.75 18 7.5 18s3.33.48 4.5 1.25m0-13C13.17 5.48 14.75 5 16.5 5c1.75 0 3.33.48 4.5 1.25v13C19.83 18.48 18.25 18 16.5 18c-1.75 0-3.33.48-4.5 1.25',
  risk: 'M12 9v2m0 4h.01m-6.94 4h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z',
  leave: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  homework: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  chat: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.4-4 8-9 8a9.9 9.9 0 01-4.3-.9L3 20l1.4-3.7A7.5 7.5 0 013 12c0-4.4 4-8 9-8s9 3.6 9 8z',
  general: 'M11 5.9v12.2a1.8 1.8 0 01-3.4.7L5.2 14H4a2 2 0 01-2-2v-1a2 2 0 012-2h1.2l2.4-4.8A1.8 1.8 0 0111 5.9zM15 9a3 3 0 010 6m3-9a7 7 0 010 12',
};

/** What a notification type looks like and where it leads, when the row itself carries no title/link. */
interface TypeMeta { titleKey: string; icon: string; tone: ValueTileTone; page?: string }
const BY_TYPE: Record<string, TypeMeta> = {
  check_in: { titleKey: 'notifications.type_check_in', icon: ICON.checkIn, tone: 'success', page: 'attendance' },
  check_out: { titleKey: 'notifications.type_check_out', icon: ICON.checkOut, tone: 'primary', page: 'attendance' },
  absence: { titleKey: 'notifications.type_absence', icon: ICON.absence, tone: 'danger', page: 'attendance' },
  grade: { titleKey: 'notifications.type_grade', icon: ICON.grade, tone: 'primary', page: 'grades' },
  transaction: { titleKey: 'notifications.type_transaction', icon: ICON.wallet, tone: 'success', page: 'wallet?tab=history' },
  fee: { titleKey: 'notifications.type_fee', icon: ICON.fee, tone: 'warning', page: 'fees' },
  behavior: { titleKey: 'notifications.type_behavior', icon: ICON.behavior, tone: 'warning', page: 'behavior' },
  transport: { titleKey: 'notifications.type_transport', icon: ICON.bus, tone: 'warning', page: 'transport' },
  library: { titleKey: 'notifications.type_library', icon: ICON.book, tone: 'neutral', page: 'library' },
  at_risk: { titleKey: 'notifications.type_at_risk', icon: ICON.risk, tone: 'danger' },
  general: { titleKey: 'notifications.type_general', icon: ICON.general, tone: 'primary' },
};

// "General" notices are many things: guess the topic from the link or the text.
const GENERAL_TOPICS: { match: RegExp; meta: Partial<TypeMeta> }[] = [
  { match: /leave|ລາພັກ|ໃບລາ/i, meta: { titleKey: 'notifications.type_leave', icon: ICON.leave, tone: 'warning' } },
  { match: /assignment|homework|ວຽກບ້ານ/i, meta: { titleKey: 'notifications.type_homework', icon: ICON.homework, tone: 'success', page: 'assignments' } },
  { match: /chat|message|ຂໍ້ຄວາມໃໝ່/i, meta: { titleKey: 'notifications.type_chat', icon: ICON.chat, tone: 'primary', page: 'chat' } },
  { match: /holiday|ວັນພັກ/i, meta: { titleKey: 'notifications.type_holiday', icon: ICON.leave, tone: 'success', page: 'calendar' } },
];

/**
 * Title key, icon, colour and target page of a notification. `portal` is the
 * current portal's base route ("/parent", "/teacher", "/admin").
 */
export function notificationMeta(n: NotificationItem, portal: string) {
  let meta: TypeMeta = BY_TYPE[n.type] ?? BY_TYPE.general!;
  if (n.type === 'general') {
    const text = `${n.link ?? ''} ${n.titleEn ?? ''} ${n.titleLo ?? ''} ${n.messageEn} ${n.messageLo}`;
    const topic = GENERAL_TOPICS.find((g) => g.match.test(text));
    if (topic) meta = { ...meta, ...topic.meta };
  }
  // A link stored on the row wins; otherwise the type's page, only inside the parent/teacher portals.
  const link = n.link || (meta.page && (portal === '/parent' || (portal === '/teacher' && meta.page === 'chat')) ? `${portal}/${meta.page}` : null);
  return { titleKey: meta.titleKey, icon: meta.icon, tone: meta.tone, link };
}
