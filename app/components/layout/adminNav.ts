// The admin portal's navigation and the permission each page needs. The layout
// shows only the entries the signed-in role may use, and the route middleware
// uses the same table to keep people out of pages they cannot use. The server
// checks every request regardless; this keeps the UI honest about it.

export type AdminPermission = string;

export interface AdminNavItem {
  to: string;
  key: string;
  icon: string;
  /** Any one of these grants the page. */
  permission: AdminPermission | AdminPermission[];
}

export interface AdminNavSection {
  key: string;
  collapsible?: boolean;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavSection[] = [
  { key: 'overview', items: [
    { to: '/admin', key: 'nav.dashboard', icon: 'IconDashboard', permission: 'dashboard.view' },
  ] },
  { key: 'people', items: [
    { to: '/admin/students', key: 'nav.students', icon: 'IconStudents', permission: 'students.view' },
    { to: '/admin/teachers', key: 'nav.teachers', icon: 'IconTeachers', permission: 'teachers.view' },
    { to: '/admin/teacher-leaves', key: 'nav.teacherLeaves', icon: 'IconLeave', permission: 'teachers.leave_manage' },
    { to: '/admin/parents', key: 'nav.parents', icon: 'IconParents', permission: 'parents.view' },
  ] },
  { key: 'attendance', items: [
    { to: '/admin/cards', key: 'nav.cards', icon: 'IconUsers', permission: 'cards.view' },
    { to: '/admin/attendance', key: 'nav.scanSimulator', icon: 'IconAttendance', permission: 'attendance.manual_tap' },
    { to: '/admin/attendance/dismissals', key: 'nav.classDismissals', icon: 'IconSchedule', permission: 'attendance.manage' },
    { to: '/admin/leaves', key: 'nav.leaveRequests', icon: 'IconSchedule', permission: 'leave.manage' },
  ] },
  { key: 'academics', items: [
    { to: '/admin/classes', key: 'nav.classes', icon: 'IconClasses', permission: 'academics.view' },
    { to: '/admin/academics/subjects', key: 'nav.subjects', icon: 'IconReports', permission: 'academics.view' },
    { to: '/admin/academics/class-subjects', key: 'nav.classSubjects', icon: 'IconClasses', permission: 'academics.view' },
    { to: '/admin/academics/schedule', key: 'nav.schedule', icon: 'IconSchedule', permission: 'academics.view' },
    { to: '/admin/academics/grades', key: 'nav.grades', icon: 'IconReports', permission: 'grades.view' },
    { to: '/admin/academics/assignments', key: 'nav.assignments', icon: 'IconLeave', permission: 'assignments.view' },
    { to: '/admin/settings/academic-terms', key: 'nav.academicTerms', icon: 'IconSchedule', permission: 'academics.view' },
    { to: '/admin/calendar', key: 'nav.calendar', icon: 'IconSchedule', permission: 'academics.view' },
    { to: '/admin/academics/promotion', key: 'nav.promotion', icon: 'IconStudents', permission: 'academics.manage' },
    { to: '/admin/academics/summer', key: 'nav.summer', icon: 'IconStudents', permission: 'academics.view' },
  ] },
  { key: 'finance', items: [
    { to: '/admin/finance/payroll', key: 'nav.payroll', icon: 'IconReports', permission: 'finance.view' },
    { to: '/admin/finance/expenses', key: 'nav.expenses', icon: 'IconReports', permission: 'finance.view' },
    { to: '/admin/finance/top-ups', key: 'nav.topUps', icon: 'IconWallet', permission: 'finance.view' },
    { to: '/admin/finance', key: 'nav.wallets', icon: 'IconWallet', permission: 'finance.view' },
    { to: '/admin/finance/spending-limits', key: 'nav.spendingLimits', icon: 'IconSettings', permission: 'finance.view' },
  ] },
  // The school's shops: selling, their products, and the shops themselves (sales figures stay under Reports).
  { key: 'shops', items: [
    { to: '/admin/finance/pos', key: 'nav.pos', icon: 'IconShop', permission: 'finance.pos' },
    { to: '/admin/finance/products', key: 'nav.shopProducts', icon: 'IconShop', permission: ['finance.pos', 'finance.shops_manage'] },
    { to: '/admin/finance/categories', key: 'nav.shopCategories', icon: 'IconShop', permission: ['finance.pos', 'finance.shops_manage'] },
    { to: '/admin/finance/my-sales', key: 'nav.mySales', icon: 'IconShop', permission: ['finance.pos', 'finance.view'] },
    { to: '/admin/finance/shop-payouts', key: 'nav.shopPayouts', icon: 'IconShop', permission: 'finance.view' },
    { to: '/admin/finance/shops', key: 'nav.shops', icon: 'IconShop', permission: 'finance.view' },
  ] },
  { key: 'fees', items: [
    { to: '/admin/fees', key: 'nav.invoices', icon: 'IconReports', permission: 'fees.view' },
    { to: '/admin/fees/structures', key: 'nav.feeStructures', icon: 'IconSettings', permission: 'fees.view' },
  ] },
  { key: 'communication', items: [
    { to: '/admin/announcements', key: 'nav.announcements', icon: 'IconNotifications', permission: 'announcements.manage' },
    { to: '/admin/notifications', key: 'nav.notifications', icon: 'IconNotifications', permission: 'notifications.manage' },
  ] },
  { key: 'behavior', items: [
    { to: '/admin/behavior', key: 'nav.behaviorRecords', icon: 'IconBehavior', permission: 'behavior.view' },
    { to: '/admin/behavior/scores', key: 'nav.behaviorScores', icon: 'IconBehavior', permission: 'behavior.view' },
    { to: '/admin/behavior/categories', key: 'nav.behaviorCategories', icon: 'IconBehavior', permission: 'behavior.view' },
  ] },
  { key: 'transport', items: [
    { to: '/admin/transport', key: 'nav.transportLive', icon: 'IconBus', permission: 'transport.view' },
    { to: '/admin/transport/map', key: 'nav.transportMap', icon: 'IconBus', permission: 'transport.view' },
    { to: '/admin/transport/vehicles', key: 'nav.transportVehicles', icon: 'IconBus', permission: 'transport.view' },
    { to: '/admin/transport/students', key: 'nav.transportStudents', icon: 'IconBus', permission: 'transport.view' },
    { to: '/admin/transport/logs', key: 'nav.transportLogs', icon: 'IconBus', permission: 'transport.view' },
  ] },
  { key: 'library', items: [
    { to: '/admin/library', key: 'nav.libraryDesk', icon: 'IconBook', permission: 'library.view' },
    { to: '/admin/library/books', key: 'nav.libraryBooks', icon: 'IconBook', permission: 'library.view' },
    { to: '/admin/library/loans', key: 'nav.libraryLoans', icon: 'IconBook', permission: 'library.view' },
    { to: '/admin/library/categories', key: 'nav.libraryCategories', icon: 'IconBook', permission: 'library.view' },
  ] },
  { key: 'analytics', items: [
    { to: '/admin/analytics/at-risk', key: 'nav.atRisk', icon: 'IconStudents', permission: 'analytics.at_risk_view' },
  ] },
  { key: 'system', collapsible: true, items: [
    { to: '/admin/settings', key: 'nav.general', icon: 'IconSettings', permission: 'settings.manage' },
    { to: '/admin/users', key: 'nav.users', icon: 'IconUsers', permission: 'users.manage' },
    { to: '/admin/settings/permissions', key: 'nav.permissions', icon: 'IconSettings', permission: 'roles.manage' },
    { to: '/admin/settings/notifications', key: 'nav.notificationSettings', icon: 'IconNotifications', permission: 'settings.manage' },
    { to: '/admin/audit-logs', key: 'nav.auditLogs', icon: 'IconReports', permission: 'audit.view' },
  ] },
  { key: 'reports', collapsible: true, items: [
    { to: '/admin/reports', key: 'nav.overview', icon: 'IconReports', permission: 'reports.view' },
    { to: '/admin/reports/attendance', key: 'nav.attendance', icon: 'IconAttendance', permission: 'reports.view' },
    { to: '/admin/reports/grades', key: 'nav.grades', icon: 'IconReports', permission: 'reports.view' },
    { to: '/admin/reports/class-results', key: 'nav.classResults', icon: 'IconReports', permission: ['grades.view', 'reports.view'] },
    { to: '/admin/reports/students', key: 'nav.students', icon: 'IconStudents', permission: 'reports.view' },
    { to: '/admin/reports/wallet', key: 'nav.wallet', icon: 'IconWallet', permission: 'reports.view' },
    { to: '/admin/reports/fees', key: 'nav.fees', icon: 'IconWallet', permission: ['fees.view', 'reports.view'] },
    { to: '/admin/reports/debtors', key: 'nav.debtors', icon: 'IconWallet', permission: ['fees.view', 'reports.view'] },
    { to: '/admin/reports/daily-cash', key: 'nav.dailyCash', icon: 'IconWallet', permission: ['fees.view', 'finance.view', 'reports.view'] },
    { to: '/admin/reports/shop-sales', key: 'nav.shopSales', icon: 'IconDashboard', permission: ['finance.view', 'reports.view'] },
    { to: '/admin/reports/cashflow', key: 'nav.cashflow', icon: 'IconReports', permission: ['finance.view', 'reports.view'] },
  ] },
];

// Admin pages that are not menu entries.
const EXTRA_PAGES: { to: string; permission: AdminPermission }[] = [
  { to: '/admin/students/create', permission: 'students.manage' },
  { to: '/admin/finance/invoice', permission: 'fees.view' },
];

export const hasPermission = (granted: readonly string[], needed: AdminPermission | AdminPermission[]) =>
  (Array.isArray(needed) ? needed : [needed]).some((p) => granted.includes(p));

/** The permission a path needs: the most specific page whose path it falls under. */
export function permissionForPath(path: string): AdminPermission | AdminPermission[] | null {
  const pages = [...ADMIN_NAV.flatMap((s) => s.items), ...EXTRA_PAGES];
  const match = pages
    .filter((p) => path === p.to || path.startsWith(p.to + '/'))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match?.permission ?? null;
}

/**
 * Where to send someone who opened a page they cannot use: their first allowed page.
 * `pageOn` leaves out pages of modules the school turned off.
 */
/**
 * A driver: staff whose permissions are all about transport. They use the driver console on a
 * phone rather than the admin pages.
 */
export function isDriverOnly(granted: readonly string[]): boolean {
  return granted.length > 0 && granted.every((p) => p.startsWith('transport.'));
}

/** Where a staff member lands after signing in: drivers on the driver console, others on their first allowed page. */
export function staffHome(granted: readonly string[], pageOn: (path: string) => boolean = () => true): string | null {
  if (isDriverOnly(granted) && granted.includes('transport.manage') && pageOn('/admin/transport')) return '/driver/bus';
  return firstAllowedAdminPath(granted, pageOn);
}

export function firstAllowedAdminPath(granted: readonly string[], pageOn: (path: string) => boolean = () => true): string | null {
  return ADMIN_NAV.flatMap((s) => s.items).find((i) => pageOn(i.to) && hasPermission(granted, i.permission))?.to ?? null;
}
