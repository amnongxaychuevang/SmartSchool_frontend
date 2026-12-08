import type { StudentRef, UserRef } from './Academics';
import type { Money } from './Finance';

export interface Role {
  roleId: number;
  code: 'admin' | 'teacher' | 'parent' | string;
  nameEn: string;
  nameLo: string;
  /** Which portal the role signs in to; custom roles are always 'admin'. */
  portal?: 'admin' | 'teacher' | 'parent';
}

export interface AuditLog {
  auditId: number;
  userId: number | null;
  action: string;
  entityType: string;
  entityId: string | null;
  detail: unknown;
  ipAddress: string | null;
  createdAt: string;
  user?: UserRef | null;
}

export interface Announcement {
  announcementId: number;
  titleEn: string;
  titleLo: string;
  contentEn: string;
  contentLo: string;
  targetAudience: 'all' | 'teachers' | 'parents' | 'class';
  classId?: number | null;
  class?: { classNameEn: string; classNameLo: string } | null;
  publishDate: string;
  expiryDate?: string | null;
  author?: UserRef;
}

export interface LeaveRequest {
  leaveId: number;
  studentId: number;
  parentUserId: number;
  startDate: string;
  endDate: string;
  reason: string | null;
  documentUrl: string | null;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  student?: StudentRef;
  parent?: UserRef & { phoneNumber?: string | null };
  approver?: UserRef | null;
}

/** One student's attendance for one school day. */
export interface DailyAttendance {
  id: number;
  date: string; // "YYYY-MM-DDT00:00:00.000Z" — a calendar date
  status: 'present' | 'absent' | 'late' | 'excused';
  firstCheckIn: string | null;
  lastCheckOut?: string | null;
  note: string | null;
}

export interface AttendanceLog {
  logId: number;
  studentId: number;
  logType: 'check_in' | 'check_out';
  logTime: string;
  gateLocationEn: string | null;
  gateLocationLo: string | null;
}

export interface ScanResult {
  success: boolean;
  logId?: number;
  gateLocation?: string | null;
  /** Minutes late on the day's first check-in; minutes early on a check-out (null = not applicable). */
  lateMinutes?: number | null;
  earlyLeaveMinutes?: number | null;
  /** Out during the lunch break; expected back by lunchEnd ("HH:MM"). */
  lunchOut?: boolean;
  lunchEnd?: string | null;
  /** Back from the lunch break (lateMinutes then counts from lunchEnd). */
  afternoon?: boolean;
  /** Today's early dismissal time for the student's class, if any. */
  dismissedAt?: string | null;
  /** An approved leave covers today. */
  excused?: boolean;
  logType: 'check_in' | 'check_out';
  studentId: number;
  time: string;
  cardUid?: string;
  /** A repeat scan: nothing was recorded; logType/time are those of the earlier log. */
  duplicate?: boolean;
  /** 'duplicate' = same card read again within seconds; 'min_stay' = tapped again soon after arriving. */
  duplicateReason?: 'duplicate' | 'min_stay';
  student?: {
    fullNameLo: string;
    fullNameEn: string;
    studentCode: string;
    photoUrl: string | null;
    class?: { classNameLo?: string; classNameEn?: string } | null;
  } | null;
}

/** GET /attendance/scans/today: the day's gate logs, newest first, with whole-day counts. */
export interface TodayScans {
  logs: {
    logId: number;
    logType: 'check_in' | 'check_out';
    logTime: string;
    gateLocationEn: string | null;
    lateMinutes: number | null;
    earlyLeaveMinutes: number | null;
    student: {
      studentId: number; studentCode: string; fullNameEn: string; fullNameLo: string; photoUrl: string | null;
      classStudents?: { class: { classNameEn: string; classNameLo: string } }[];
    } | null;
  }[];
  total: number;
  page: number;
  limit: number;
  counts: { checkIn: number; checkOut: number };
}

export type AttentionKey = 'studentLeaves' | 'teacherLeaves' | 'topUps' | 'overdueInvoices' | 'highRisk';
/** Work waiting on an admin; the API only returns items the viewer may act on. */
export interface AttentionItem { key: AttentionKey; count: number; amount?: number }

export interface DashboardStats {
  totalStudents: number;
  isSchoolDay?: boolean;
  presentToday: number;
  excusedToday?: number;
  absentToday: number;
  transactionsToday: { count: number; totalAmount: Money };
  attendanceTrend: { date: string; present: number; excused?: number; absent: number }[];
  walletTrend: { date: string; totalAmount: number }[];
  needsAttention?: AttentionItem[];
}
