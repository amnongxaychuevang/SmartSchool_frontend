import { useApiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { ApiResponse } from './types';
import type { ScheduleSlot } from './AcademicsRepository';
import type { Student } from '../../domain/models/Student';
import type { Grade } from '../../domain/models/Academics';
import type { Wallet, WalletTransaction, SpendingLimit, TopUpRequest, StudentCard, Invoice } from '../../domain/models/Finance';
import type { Announcement, DailyAttendance, LeaveRequest } from '../../domain/models/School';
import type { PaymentInfo } from '../../application/stores/settings';
import type { LessonPage } from '../../domain/models/LessonAttendance';

interface Bilingual { nameEn?: string; nameLo?: string }
export interface ChildBehavior {
  summary: { finalScore: number; totalMerits: number; totalDemerits: number; rating: 'excellent' | 'good' | 'fair' | 'needs_improvement' };
  records: {
    recordId: number; type: 'merit' | 'demerit'; titleEn: string; titleLo: string; description: string | null;
    points: number; incidentDate: string; actionTaken: string | null; category: (Bilingual & { categoryId: number }) | null;
  }[];
}
export interface BusStop { nameEn?: string; nameLo?: string; time?: string }
export interface BusVehicleInfo { plateNumber: string; model: string | null; driverName: string; driverPhone: string }
export interface ChildTransport {
  assignment: {
    pickupStop: string | null; dropoffStop: string | null; isActive: boolean;
    vehicle: BusVehicleInfo | null;
    route: { routeId?: number; routeNameEn: string; routeNameLo: string; description: string | null; stops: BusStop[] | null; vehicle: BusVehicleInfo | null };
  } | null;
  logs: {
    logId: number; logType: 'board' | 'alight'; direction: 'to_school' | 'to_home'; logTime: string; location: string | null;
    vehicle: { plateNumber: string } | null; route: { routeNameEn: string; routeNameLo: string } | null;
  }[];
}
export interface ChildLoan {
  loanId: number; borrowedDate: string; dueDate: string; returnedDate: string | null; renewCount: number;
  status: 'borrowed' | 'returned' | 'overdue' | 'lost';
  book: { titleEn: string; titleLo: string; author: string; coverUrl?: string | null };
}

export interface ChildAssignmentSubmission {
  submissionId: number;
  assignmentId: number;
  studentId: number;
  fileUrl: string;
  fileName: string | null;
  fileSize: number | null;
  submittedAt: string;
  status: 'submitted' | 'graded' | 'late';
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  gradedAt: string | null;
  grader?: { fullNameEn: string; fullNameLo: string } | null;
}

export interface ChildAssignment {
  assignmentId: number;
  title: string;
  description: string | null;
  dueDate: string;
  subject: { subjectNameEn: string; subjectNameLo: string } | null;
  creator: { fullNameEn: string; fullNameLo: string } | null;
  mySubmission?: ChildAssignmentSubmission | null;
}

export interface ChildAttendancePage {
  items: (DailyAttendance & {
    lastCheckOut: string | null;
    student: {
      studentId: number;
      studentCode: string;
      fullNameEn: string;
      fullNameLo: string;
      /** This school year's class. */
      class: { classNameEn: string; classNameLo: string } | null;
    };
  })[];
  total: number;
  page: number;
  limit: number;
  /** Days per status in the chosen month (or overall). */
  summary: Record<'present' | 'late' | 'absent' | 'excused', number>;
}

export class ParentRepository {
  async getMyChildren() {
    return useApiClient()<ApiResponse<Student[]>>('/parents/me/children', { method: 'GET' });
  }

  async getChildAttendance(studentId: number) {
    return useApiClient()<ApiResponse<DailyAttendance[]>>(`/parents/me/children/${studentId}/attendance`, { method: 'GET' });
  }

  /**
   * One page of days, newest first, for all of the parent's children (studentId empty) or one;
   * month "YYYY-MM" or empty for every month.
   */
  /** Lesson-by-lesson attendance (each subject teacher's register), by month, paged. */
  async getLessonAttendancePage(params: { studentId?: number | null; month?: string; status?: string; page: number; limit: number }) {
    const res = await useApiClient()<ApiResponse<LessonPage>>('/parents/me/lesson-attendance', {
      method: 'GET',
      query: {
        page: params.page,
        limit: params.limit,
        ...(params.studentId ? { studentId: params.studentId } : {}),
        ...(params.month ? { month: params.month } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    });
    return res.data;
  }

  async getAttendancePage(params: { studentId?: number | null; month?: string; status?: string; page: number; limit: number }) {
    return useApiClient()<ApiResponse<ChildAttendancePage>>('/parents/me/attendance', {
      method: 'GET',
      query: {
        page: params.page,
        limit: params.limit,
        ...(params.studentId ? { studentId: params.studentId } : {}),
        ...(params.month ? { month: params.month } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    });
  }

  async getChildGrades(studentId: number) {
    return useApiClient()<ApiResponse<Grade[]>>(`/parents/me/children/${studentId}/grades`, { method: 'GET' });
  }

  async getChildWallet(studentId: number) {
    return useApiClient()<ApiResponse<Wallet | null>>(`/parents/me/children/${studentId}/wallet`, { method: 'GET' });
  }

  async getChildBehavior(studentId: number) {
    const res = await useApiClient()<ApiResponse<ChildBehavior>>(`/parents/me/children/${studentId}/behavior`, { method: 'GET' });
    return res.data;
  }

  async getChildTransport(studentId: number) {
    const res = await useApiClient()<ApiResponse<ChildTransport>>(`/parents/me/children/${studentId}/transport`, { method: 'GET' });
    return res.data;
  }

  async getChildLibrary(studentId: number) {
    const res = await useApiClient()<ApiResponse<{ loans: ChildLoan[] }>>(`/parents/me/children/${studentId}/library`, { method: 'GET' });
    return res.data.loans;
  }



  async getAnnouncements() {
    return useApiClient()<ApiResponse<Announcement[]>>('/parents/me/announcements', { method: 'GET' });
  }

  async getChildSchedule(studentId: number) {
    return useApiClient()<ApiResponse<ScheduleSlot[]>>(`/parents/me/children/${studentId}/schedule`, { method: 'GET' });
  }

  async getLeaveRequests(studentId: number) {
    return useApiClient()<ApiResponse<LeaveRequest[]>>(`/parents/me/children/${studentId}/leave-requests`, { method: 'GET' });
  }

  async createLeaveRequest(studentId: number, data: { startDate: string, endDate: string, reason?: string, documentUrl?: string }) {
    return useApiClient()<ApiResponse<LeaveRequest>>(`/parents/me/children/${studentId}/leave-requests`, { method: 'POST', body: data });
  }

  async getSpendingLimits(studentId: number) {
    return useApiClient()<ApiResponse<SpendingLimit | null>>(`/parents/me/children/${studentId}/spending-limits`, { method: 'GET' });
  }

  async updateSpendingLimits(studentId: number, data: { dailyMax: number | null, weeklyMax: number | null, perTransactionMax: number | null, alertThreshold: number | null }) {
    return useApiClient()<ApiResponse<SpendingLimit>>(`/parents/me/children/${studentId}/spending-limits`, { method: 'PUT', body: data });
  }

  /** The child's invoices (voided ones left out), each with its payments, newest due date first. */
  async getChildInvoices(studentId: number) {
    const res = await useApiClient()<ApiResponse<{ invoices: Invoice[] }>>(`/parents/me/children/${studentId}/invoices`, { method: 'GET' });
    return res.data.invoices;
  }

  async uploadSlip(file: File) {
    const formData = new FormData();
    formData.append('slip', file);
    return useApiClient()<ApiResponse<{ url: string }>>(API_ENDPOINTS.uploads.slip, { method: 'POST', body: formData });
  }

  async requestTopUp(data: { studentId: number; amount: number; method: string; slipUrl?: string }) {
    return useApiClient()<ApiResponse<{ request: TopUpRequest }>>(API_ENDPOINTS.topUps.requests, { method: 'POST', body: data });
  }

  /** One page of the signed-in parent's requests for one child, newest first (optionally one status). */
  async getTopUpRequestPage(studentId: number, params: { page: number; limit: number; status?: TopUpRequest['status'] }) {
    const res = await useApiClient()<ApiResponse<{ requests: TopUpRequest[]; total: number }>>(API_ENDPOINTS.topUps.requests, {
      method: 'GET',
      query: { studentId, page: params.page, limit: params.limit, ...(params.status ? { status: params.status } : {}) },
    });
    return { items: res.data.requests, total: res.data.total };
  }

  /** One page of the child's wallet history, newest first. */
  async getChildTransactions(studentId: number, params: { page: number; limit: number }) {
    const res = await useApiClient()<ApiResponse<{ items: WalletTransaction[]; total: number }>>(
      `/parents/me/children/${studentId}/wallet/transactions`,
      { method: 'GET', query: { page: params.page, limit: params.limit } },
    );
    return { items: res.data.items, total: res.data.total };
  }

  // ── Paged lists (pages of 20 on the web, 30 at a time in the app): each returns { items, total } ──

  async getAnnouncementPage(params: { page: number; limit: number; search?: string }) {
    const res = await useApiClient()<ApiResponse<{ items: Announcement[]; total: number }>>('/parents/me/announcements', { method: 'GET', query: params });
    return res.data;
  }

  async getLeaveRequestPage(studentId: number, params: { page: number; limit: number }) {
    const res = await useApiClient()<ApiResponse<{ items: LeaveRequest[]; total: number }>>(`/parents/me/children/${studentId}/leave-requests`, { method: 'GET', query: params });
    return res.data;
  }

  /** One page of leave requests for all the parent's children, each with the child's name. */
  async getAllLeaveRequestPage(params: { page: number; limit: number; search?: string }) {
    const res = await useApiClient()<ApiResponse<{ items: LeaveRequest[]; total: number }>>('/parents/me/leave-requests', { method: 'GET', query: params });
    return res.data;
  }

  /** Upload a medical certificate photo; returns its stored path for the leave request. */
  async uploadLeaveDocument(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await useApiClient()<ApiResponse<{ url: string }>>('/uploads/leave-document', { method: 'POST', body: formData });
    return res.data.url;
  }

  async getChildLoanPage(studentId: number, params: { page: number; limit: number; search?: string }) {
    const res = await useApiClient()<ApiResponse<{ items: ChildLoan[]; total: number; summary: { open: number; overdue: number; total: number } }>>(`/parents/me/children/${studentId}/library`, { method: 'GET', query: params });
    return res.data;
  }

  async getChildBusLogPage(studentId: number, params: { page: number; limit: number; search?: string }) {
    const res = await useApiClient()<ApiResponse<{ items: ChildTransport['logs']; total: number }>>(`/parents/me/children/${studentId}/transport/logs`, { method: 'GET', query: params });
    return res.data;
  }

  async getChildBehaviorRecordPage(studentId: number, params: { page: number; limit: number; search?: string }) {
    const res = await useApiClient()<ApiResponse<{ items: ChildBehavior['records']; total: number }>>(`/parents/me/children/${studentId}/behavior/records`, { method: 'GET', query: params });
    return res.data;
  }

  async getChildCards(studentId: number) {
    const res = await useApiClient()<ApiResponse<StudentCard[]>>(`/parents/me/children/${studentId}/cards`, { method: 'GET' });
    return res.data;
  }

  /** Blocks the card at once (no taps, no purchases); only the school can issue a new one. */
  async reportCardLost(studentId: number, cardId: number) {
    const res = await useApiClient()<ApiResponse<StudentCard>>(`/parents/me/children/${studentId}/cards/${cardId}/report-lost`, { method: 'POST' });
    return res.data;
  }

  async getPaymentInfo() {
    const res = await useApiClient()<ApiResponse<PaymentInfo | null>>('/parents/me/payment-info', { method: 'GET' });
    return res.data;
  }

  async getChildAssignments(studentId: number): Promise<ChildAssignment[]> {
    const res = await useApiClient()<ApiResponse<{ assignments: ChildAssignment[] }>>(`/assignments/student/${studentId}`, { method: 'GET' });
    return res.data.assignments;
  }

  async submitAssignment(assignmentId: number, studentId: number, file: File) {
    const formData = new FormData();
    formData.append('studentId', String(studentId));
    formData.append('file', file);
    const res = await useApiClient()<ApiResponse<{ submission: ChildAssignmentSubmission }>>(`/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: formData,
    });
    return res.data.submission;
  }
}

export const parentRepository = new ParentRepository();
