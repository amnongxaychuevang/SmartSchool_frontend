import { useApiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { ApiResponse, Paged } from './types';
import type { ScheduleSlot } from './AcademicsRepository';
import type { Student } from '../../domain/models/Student';
import type { SchoolClass } from '../../domain/models/SchoolClass';
import type { Announcement, LeaveRequest } from '../../domain/models/School';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export interface DailyAttendanceRecord {
  studentId: number;
  status: AttendanceStatus;
  source: 'card' | 'teacher' | 'leave' | 'auto';
  firstCheckIn: string | null;
  lastCheckOut: string | null;
  note: string | null;
}

/** Counts of a saved register, and when it was last saved. */
export interface RegisterSummary {
  total: number; present: number; absent: number; late: number; excused: number;
  at: string;
}
interface Named { classNameEn: string; classNameLo: string }
/** One of the teacher's lessons on a day, and whether its register was taken. */
/** Where a register stands, worked out by the server on the school's clock. */
export type RegisterState = 'checked' | 'now' | 'missing' | 'later';
export interface PeriodCard {
  state: RegisterState;
  scheduleId: number;
  startTime: string;
  endTime: string;
  roomNumber: string | null;
  class: Named & { classId: number };
  subject: { subjectId: number; subjectNameEn: string; subjectNameLo: string };
  studentCount: number;
  checked: RegisterSummary | null;
}
export interface RegisterStudent {
  studentId: number; studentCode: string; fullNameEn: string; fullNameLo: string; photoUrl: string | null;
  status: AttendanceStatus;
  /** The day's own record: gate times, leave, the morning register. */
  day: { status: AttendanceStatus; source: DailyAttendanceRecord['source']; firstCheckIn: string | null; lastCheckOut: string | null } | null;
}
export interface PeriodRoster {
  period: Omit<PeriodCard, 'studentCount' | 'checked' | 'state'>;
  checked: boolean;
  students: RegisterStudent[];
}

export interface PeriodDay {
  date: string;
  current: number | null;
  todo: PeriodCard[];
  done: PeriodCard[];
}

export class TeacherRepository {
  /**
   * The teacher's lessons on `date`, split by the server into still to do and done;
   * `current` is the lesson being taught now with no register yet.
   */
  async getPeriodDay(date: string) {
    const res = await useApiClient()<ApiResponse<PeriodDay>>(API_ENDPOINTS.attendance.periods, { method: 'GET', query: { date } });
    return res.data;
  }

  /** One lesson's register for a day. */
  async getPeriod(scheduleId: number, date: string) {
    const res = await useApiClient()<ApiResponse<PeriodRoster>>(API_ENDPOINTS.attendance.period(scheduleId), { method: 'GET', query: { date } });
    return res.data;
  }

  async savePeriod(scheduleId: number, date: string, records: { studentId: number; status: AttendanceStatus }[]) {
    return useApiClient()(API_ENDPOINTS.attendance.period(scheduleId), { method: 'PUT', body: { date, records } });
  }

  async getMyClasses() {
    // Assuming backend filters by logged-in teacher role
    return useApiClient()<ApiResponse<Paged<'classes', SchoolClass>>>(API_ENDPOINTS.classes.list, { method: 'GET' });
  }

  async getMyStudents(classId: number) {
    return useApiClient()<ApiResponse<Paged<'students', Student>>>(`${API_ENDPOINTS.students.list}?classId=${classId}&limit=200`, { method: 'GET' });
  }

  async getDailyAttendance(classId: number, date: string) {
    return useApiClient()<{ success: boolean; data: { records: DailyAttendanceRecord[] } }>(
      `${API_ENDPOINTS.attendance.daily}?classId=${classId}&date=${date}`, { method: 'GET' });
  }

  async saveAttendance(classId: number, date: string, records: { studentId: number; status: AttendanceStatus; note?: string }[]) {
    return useApiClient()(API_ENDPOINTS.attendance.daily, { method: 'PUT', body: { classId, date, records } });
  }

  async getSchedules() {
    return useApiClient()<ApiResponse<ScheduleSlot[]>>(API_ENDPOINTS.schedules.list, { method: 'GET' });
  }

  async getAnnouncements() {
    return useApiClient()<ApiResponse<Announcement[]>>(API_ENDPOINTS.announcements.base, { method: 'GET' });
  }

  /** One page of the announcements this teacher can see, newest first. */
  async getAnnouncementPage(params: { page: number; limit: number; search?: string }) {
    const res = await useApiClient()<ApiResponse<Announcement[]> & { meta?: { total: number } }>(API_ENDPOINTS.announcements.base, { method: 'GET', query: params });
    return { items: res.data ?? [], total: res.meta?.total ?? 0 };
  }

  /** One page of leave requests from this teacher's homeroom classes. */
  async getLeaveRequestPage(params: { page: number; limit: number }) {
    const res = await useApiClient()<ApiResponse<Paged<'requests', LeaveRequest>>>(API_ENDPOINTS.leaveRequests.list, { method: 'GET', query: params });
    return { items: res.data.requests, total: res.data.total };
  }

  async getLeaveRequests(params: { status?: LeaveRequest['status']; page?: number; limit?: number } = {}) {
    return useApiClient()<ApiResponse<Paged<'requests', LeaveRequest>>>(API_ENDPOINTS.leaveRequests.list, { method: 'GET', query: params });
  }

  async updateLeaveRequestStatus(leaveId: number, status: 'approved' | 'rejected') {
    return useApiClient()<ApiResponse<{ request: LeaveRequest }>>(`${API_ENDPOINTS.leaveRequests.list}/${leaveId}/status`, { method: 'PUT', body: { status } });
  }
}

export const teacherRepository = new TeacherRepository();
