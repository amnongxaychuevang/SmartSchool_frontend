import { useApiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { ApiResponse, Paged } from './types';
import type { Subject, Grade, GradeType, Card, AppNotification, Payload } from '../../domain/models/Academics';

export interface AcademicTerm {
  termId: number;
  academicYear: string;
  termNameEn: string;
  termNameLo: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'upcoming' | 'completed';
}

type Named = { fullNameEn: string; fullNameLo: string };

export interface ScheduleSlot {
  scheduleId: number;
  classSubjectId: number;
  classId: number;
  subjectId: number;
  teacherId: number | null;
  dayOfWeek: number; // 0 = Sunday
  startTime: string; // "1970-01-01THH:MM:00.000Z"
  endTime: string;
  roomNumber: string | null;
  class: { classNameEn: string; classNameLo: string };
  subject: { subjectId: number; subjectCode: string | null; subjectNameEn: string; subjectNameLo: string };
  teacher: Named | null;
}
export interface ClassSubject {
  id: number;
  classId: number;
  subjectId: number;
  teacherId: number | null;
  termId: number;
  class: { classId: number; classNameEn: string; classNameLo: string; academicYear: string };
  subject: { subjectId: number; subjectCode: string | null; subjectNameEn: string; subjectNameLo: string };
  teacher: (Named & { userId: number }) | null;
  term: Pick<AcademicTerm, 'termId' | 'termNameEn' | 'termNameLo' | 'academicYear' | 'status'>;
}

export interface GradeSheetKey {
  classSubjectId: number;
  gradeTypeId: number | null;
  gradeMonth: string | null;
}
export interface GradeSheet {
  students: { studentId: number; studentCode: string; fullNameEn: string; fullNameLo: string | null; photoUrl: string | null }[];
  grades: { gradeId: number; studentId: number; score: string | number | null; maxScore: string | number; remarks: string | null; isPublished: boolean }[];
}

export const academicsRepository = {
  // Subjects
  async getSubjects(params: { search?: string; page?: number; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const url = query.toString() ? `${API_ENDPOINTS.subjects.list}?${query}` : API_ENDPOINTS.subjects.list;
    const res = await useApiClient()<ApiResponse<Paged<'subjects', Subject>>>(url, { method: 'GET' });
    return res.data;
  },

  async getAllSubjects() {
    const res = await useApiClient()<ApiResponse<Subject[]>>(`${API_ENDPOINTS.subjects.list}/all`, { method: 'GET' });
    return res.data;
  },

  async createSubject(payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ subject: Subject }>>(API_ENDPOINTS.subjects.list, {
      method: 'POST',
      body: payload
    });
    if (!res.success) throw new Error('Failed to create subject');
    return res.data.subject;
  },

  async updateSubject(subjectId: number, payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ subject: Subject }>>(`${API_ENDPOINTS.subjects.list}/${subjectId}`, {
      method: 'PUT',
      body: payload
    });
    if (!res.success) throw new Error('Failed to update subject');
    return res.data.subject;
  },

  async deleteSubject(subjectId: number) {
    const res = await useApiClient()<{ success: boolean }>(`${API_ENDPOINTS.subjects.list}/${subjectId}`, {
      method: 'DELETE'
    });
    if (!res.success) throw new Error('Failed to delete subject');
    return true;
  },

  // Grades
  async getGrades(params: { classId?: number; subjectId?: number; studentId?: number; termId?: number; academicYear?: string; search?: string; gradeMonth?: string; page?: number; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.gradeMonth) query.set('gradeMonth', params.gradeMonth);
    if (params.classId) query.set('classId', String(params.classId));
    if (params.subjectId) query.set('subjectId', String(params.subjectId));
    if (params.studentId) query.set('studentId', String(params.studentId));
    if (params.termId) query.set('termId', String(params.termId));
    if (params.academicYear) query.set('academicYear', params.academicYear);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const url = query.toString() ? `${API_ENDPOINTS.grades.list}?${query}` : API_ENDPOINTS.grades.list;
    const res = await useApiClient()<ApiResponse<Paged<'grades', Grade>>>(url, { method: 'GET' });
    return res.data;
  },

  async getGradeTypes() {
    const res = await useApiClient()<ApiResponse<{ gradeTypes: GradeType[] }>>(API_ENDPOINTS.grades.types, { method: 'GET' });
    return res.data;
  },

  /** A grade sheet (class subject + grade type + month): the class roster and the grades already entered. */
  async getGradeSheet(params: GradeSheetKey) {
    const query = new URLSearchParams({ classSubjectId: String(params.classSubjectId) });
    if (params.gradeTypeId) query.set('gradeTypeId', String(params.gradeTypeId));
    if (params.gradeMonth) query.set('gradeMonth', params.gradeMonth);
    const res = await useApiClient()<ApiResponse<GradeSheet>>(`${API_ENDPOINTS.grades.sheet}?${query}`, { method: 'GET' });
    return res.data;
  },

  /** Saves a whole sheet; a student's existing grade on it is updated, not duplicated. */
  async saveGradeSheet(payload: GradeSheetKey & {
    maxScore: number;
    isPublished: boolean;
    entries: { studentId: number; score: number; remarks?: string | null }[];
  }) {
    const res = await useApiClient()<ApiResponse<{ created: number; updated: number }>>(API_ENDPOINTS.grades.sheet, { method: 'PUT', body: payload });
    return res.data;
  },

  async createGrade(payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ grade: Grade }>>(API_ENDPOINTS.grades.list, {
      method: 'POST',
      body: payload
    });
    if (!res.success) throw new Error('Failed to create grade');
    return res.data.grade;
  },

  async updateGrade(gradeId: number, payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ grade: Grade }>>(`${API_ENDPOINTS.grades.list}/${gradeId}`, {
      method: 'PUT',
      body: payload
    });
    if (!res.success) throw new Error('Failed to update grade');
    return res.data.grade;
  },

  async deleteGrade(gradeId: number) {
    const res = await useApiClient()<{ success: boolean }>(`${API_ENDPOINTS.grades.list}/${gradeId}`, {
      method: 'DELETE'
    });
    if (!res.success) throw new Error('Failed to delete grade');
    return true;
  },

  // Cards
  async getCards(params: { search?: string; status?: string; classId?: number; page?: number; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.classId) query.set('classId', String(params.classId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const url = query.toString() ? `${API_ENDPOINTS.cards.list}?${query}` : API_ENDPOINTS.cards.list;
    const res = await useApiClient()<ApiResponse<Paged<'cards', Card>>>(url, { method: 'GET' });
    return res.data;
  },

  async createCard(payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ card: Card }>>(API_ENDPOINTS.cards.list, {
      method: 'POST',
      body: payload
    });
    if (!res.success) throw new Error('Failed to create card');
    return res.data.card;
  },

  async updateCard(cardId: number, payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ card: Card }>>(`${API_ENDPOINTS.cards.list}/${cardId}`, {
      method: 'PUT',
      body: payload
    });
    if (!res.success) throw new Error('Failed to update card');
    return res.data.card;
  },

  async deleteCard(cardId: number) {
    const res = await useApiClient()<{ success: boolean }>(`${API_ENDPOINTS.cards.list}/${cardId}`, {
      method: 'DELETE'
    });
    if (!res.success) throw new Error('Failed to delete card');
    return true;
  },

  // Notifications
  async getNotifications(params: { search?: string; status?: string; page?: number; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const url = query.toString() ? `${API_ENDPOINTS.notifications.list}?${query}` : API_ENDPOINTS.notifications.list;
    const res = await useApiClient()<ApiResponse<Paged<'notifications', AppNotification>>>(url, { method: 'GET' });
    return res.data;
  },

  async createNotification(payload: Payload) {
    const res = await useApiClient()<ApiResponse<{ notification: AppNotification }>>(API_ENDPOINTS.notifications.list, {
      method: 'POST',
      body: payload
    });
    if (!res.success) throw new Error('Failed to send notification');
    return res.data.notification;
  },

  // Academic terms
  async getTerms() {
    const res = await useApiClient()<{ success: boolean; data: { terms: AcademicTerm[] } }>(API_ENDPOINTS.academicTerms.list, { method: 'GET' });
    return res.data.terms;
  },
  async saveTerm(termId: number | null, payload: Omit<AcademicTerm, 'termId'>) {
    const url = termId ? `${API_ENDPOINTS.academicTerms.list}/${termId}` : API_ENDPOINTS.academicTerms.list;
    const res = await useApiClient()<{ success: boolean; data: { term: AcademicTerm } }>(url, { method: termId ? 'PUT' : 'POST', body: payload });
    return res.data.term;
  },
  async deleteTerm(termId: number) {
    await useApiClient()(`${API_ENDPOINTS.academicTerms.list}/${termId}`, { method: 'DELETE' });
  },

  // Class subjects: which subject is taught to which class, by whom, in which term
  async getClassSubjects(params: { classId?: number; subjectId?: number; termId?: number } = {}) {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) query.set(k, String(v));
    const res = await useApiClient()<{ success: boolean; data: { classSubjects: ClassSubject[] } }>(
      `${API_ENDPOINTS.classSubjects.list}?${query}`, { method: 'GET' });
    return res.data.classSubjects;
  },
  async createClassSubject(payload: { classId: number; subjectId: number; termId?: number; teacherId?: number | null }) {
    const res = await useApiClient()<{ success: boolean; data: { classSubject: ClassSubject } }>(API_ENDPOINTS.classSubjects.list, { method: 'POST', body: payload });
    return res.data.classSubject;
  },
  async setClassSubjectTeacher(id: number, teacherId: number | null) {
    const res = await useApiClient()<{ success: boolean; data: { classSubject: ClassSubject } }>(`${API_ENDPOINTS.classSubjects.list}/${id}`, { method: 'PUT', body: { teacherId } });
    return res.data.classSubject;
  },
  async deleteClassSubject(id: number) {
    await useApiClient()(`${API_ENDPOINTS.classSubjects.list}/${id}`, { method: 'DELETE' });
  },

  // Timetable slots
  async getSchedules(params: { classId?: number; termId?: number } = {}) {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) query.set(k, String(v));
    const res = await useApiClient()<{ success: boolean; data: ScheduleSlot[] }>(`${API_ENDPOINTS.schedules.list}?${query}`, { method: 'GET' });
    return res.data;
  },
  async saveSchedule(scheduleId: number | null, payload: { classSubjectId: number; dayOfWeek: number; startTime: string; endTime: string; roomNumber?: string | null }) {
    const url = scheduleId ? `${API_ENDPOINTS.schedules.list}/${scheduleId}` : API_ENDPOINTS.schedules.list;
    const res = await useApiClient()<{ success: boolean; data: { schedule: ScheduleSlot } }>(url, { method: scheduleId ? 'PUT' : 'POST', body: payload });
    return res.data.schedule;
  },
  async deleteSchedule(scheduleId: number) {
    await useApiClient()(`${API_ENDPOINTS.schedules.list}/${scheduleId}`, { method: 'DELETE' });
  },
};
