import { defineStore } from 'pinia';
import { adminRepository } from '../../infrastructure/api/AdminRepository';
import type { Payload } from '../../domain/models/Academics';
import type { AuditLog, DashboardStats } from '../../domain/models/School';
import type { SettingsData } from '../../infrastructure/api/SettingsRepository';
import { settingsRepository } from '../../infrastructure/api/SettingsRepository';
import type { Student, StudentPayload } from '../../domain/models/Student';
import type { SchoolClass } from '../../domain/models/SchoolClass';
import type { User } from '../../domain/models/User';
import type { Teacher } from '../../domain/models/Teacher';
import type { Parent } from '../../domain/models/Parent';
import { getErrorMessage } from '../../utils/errors';

export const STUDENTS_PER_PAGE = 15;
export const TEACHERS_PER_PAGE = 15;
export const PARENTS_PER_PAGE = 15;
export const CLASSES_PER_PAGE = 15;
export const USERS_PER_PAGE = 15;

export const useAdminStore = defineStore('admin', {
  state: () => ({
    // Dashboard
    stats: null as DashboardStats | null,
    statsLoading: false,

    // Students
    students: [] as Student[],
    studentsTotal: 0,
    studentsPage: 1,
    studentsLimit: STUDENTS_PER_PAGE,
    studentsSearch: '',
    studentsStatus: '',
    studentsGender: '',
    studentsClassId: 0,
    studentsLoading: false,
    studentStatuses: [] as { code: string; labelKey: string }[],

    // Users
    users: [] as User[],
    usersTotal: 0,
    usersPage: 1,
    usersLimit: USERS_PER_PAGE,
    usersRoleFilter: '' as string,
    usersSearch: '',
    usersLoading: false,

    // Teachers
    teachers: [] as Teacher[],
    teachersTotal: 0,
    teachersPage: 1,
    teachersLimit: TEACHERS_PER_PAGE,
    teachersSearch: '',
    teachersStatus: '',
    teachersGender: '',
    teachersLoading: false,

    // Parents
    parents: [] as Parent[],
    parentsTotal: 0,
    parentsPage: 1,
    parentsLimit: PARENTS_PER_PAGE,
    parentsSearch: '',
    parentsStatus: '',
    parentsLoading: false,

    // Classes
    classes: [] as SchoolClass[],
    classesTotal: 0,
    classesPage: 1,
    classesLimit: CLASSES_PER_PAGE,
    classesSearch: '',
    classesYear: '',
    classesLoading: false,

    // Genders

    // Settings
    settings: null as SettingsData | null,
    settingsLoading: false,

    // Audit logs
    auditLogs: [] as AuditLog[],
    auditLogsTotal: 0,
    auditLogsPage: 1,
    auditLogsFilters: { search: '', userId: '', entityType: '', action: '' } as { search: string; userId: string; entityType: string; action: string },
    auditLogsLoading: false,

    error: null as string | null,
  }),

  actions: {
    async fetchSettings() {
      this.settingsLoading = true;
      try {
        const res = await settingsRepository.getSettings();
        this.settings = res.data ?? null;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.settingsLoading = false;
      }
    },

    async updateSettings(payload: Payload) {
      this.settingsLoading = true;
      try {
        const res = await settingsRepository.updateSettings(payload);
        this.settings = res.data ?? null;
        return res.data;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      } finally {
        this.settingsLoading = false;
      }
    },

    async fetchStats() {
      this.statsLoading = true;
      try {
        this.stats = await adminRepository.getDashboardStats();
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.statsLoading = false;
      }
    },

    async fetchStudents(params?: { search?: string; page?: number; status?: string; gender?: string; classId?: number; limit?: number }) {
      this.studentsLoading = true;
      if (params?.search !== undefined) this.studentsSearch = params.search;
      if (params?.page !== undefined) this.studentsPage = params.page;
      if (params?.status !== undefined) this.studentsStatus = params.status;
      if (params?.gender !== undefined) this.studentsGender = params.gender;
      if (params?.classId !== undefined) this.studentsClassId = params.classId;
      if (params?.limit !== undefined) this.studentsLimit = params.limit;
      try {
        const res = await adminRepository.getStudents({ search: this.studentsSearch, page: this.studentsPage, limit: this.studentsLimit, status: this.studentsStatus, gender: this.studentsGender, classId: this.studentsClassId || undefined });
        this.students = res.students;
        this.studentsTotal = res.total;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.studentsLoading = false;
      }
    },

    async fetchStudentStatuses() {
      try {
        this.studentStatuses = await adminRepository.getStudentStatuses();
      } catch (err) {
        this.error = getErrorMessage(err);
      }
    },

    async createStudent(payload: StudentPayload) {
      try {
        const newStudent = await adminRepository.createStudent(payload);
        this.students.unshift(newStudent);
        this.studentsTotal += 1;
        return newStudent;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async updateStudent(studentId: number, payload: StudentPayload) {
      try {
        const updatedStudent = await adminRepository.updateStudent(studentId, payload);
        const idx = this.students.findIndex(s => s.studentId === studentId);
        if (idx !== -1) {
          this.students[idx] = updatedStudent;
        }
        return updatedStudent;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async fetchUsers(params?: { role?: string; search?: string; page?: number; limit?: number }) {
      this.usersLoading = true;
      if (params?.role !== undefined) this.usersRoleFilter = params.role;
      if (params?.search !== undefined) this.usersSearch = params.search;
      if (params?.page !== undefined) this.usersPage = params.page;
      if (params?.limit !== undefined) this.usersLimit = params.limit;
      try {
        const res = await adminRepository.getUsers({ role: this.usersRoleFilter, search: this.usersSearch, page: this.usersPage, limit: this.usersLimit || USERS_PER_PAGE });
        this.users = res.users;
        this.usersTotal = res.total;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.usersLoading = false;
      }
    },

    async createUser(payload: Payload) {
      try {
        const newUser = await adminRepository.createUser(payload);
        this.users.unshift(newUser);
        this.usersTotal += 1;
        return newUser;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async updateUser(userId: number, payload: Payload) {
      try {
        const updatedUser = await adminRepository.updateUser(userId, payload);
        const idx = this.users.findIndex(u => u.userId === userId);
        if (idx !== -1) {
          this.users[idx] = updatedUser;
        }
        return updatedUser;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    // Teachers
    async fetchTeachers(params?: { search?: string; page?: number; status?: string; gender?: string; limit?: number }) {
      this.teachersLoading = true;
      if (params?.search !== undefined) this.teachersSearch = params.search;
      if (params?.page !== undefined) this.teachersPage = params.page;
      if (params?.status !== undefined) this.teachersStatus = params.status;
      if (params?.gender !== undefined) this.teachersGender = params.gender;
      if (params?.limit !== undefined) this.teachersLimit = params.limit;
      try {
        const res = await adminRepository.getTeachers({ search: this.teachersSearch, page: this.teachersPage, limit: this.teachersLimit || TEACHERS_PER_PAGE, status: this.teachersStatus, gender: this.teachersGender });
        this.teachers = res.teachers;
        this.teachersTotal = res.total;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.teachersLoading = false;
      }
    },

    async createTeacher(payload: Payload) {
      try {
        const newTeacher = await adminRepository.createTeacher(payload);
        this.teachers.unshift(newTeacher);
        this.teachersTotal += 1;
        return newTeacher;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async updateTeacher(teacherId: number, payload: Payload) {
      try {
        const updatedTeacher = await adminRepository.updateTeacher(teacherId, payload);
        const idx = this.teachers.findIndex(t => t.teacherId === teacherId);
        if (idx !== -1) {
          this.teachers[idx] = updatedTeacher;
        }
        return updatedTeacher;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    // Parents
    async fetchParents(params?: { search?: string; page?: number; status?: string; limit?: number }) {
      this.parentsLoading = true;
      if (params?.search !== undefined) this.parentsSearch = params.search;
      if (params?.page !== undefined) this.parentsPage = params.page;
      if (params?.status !== undefined) this.parentsStatus = params.status;
      if (params?.limit !== undefined) this.parentsLimit = params.limit;
      try {
        const res = await adminRepository.getParents({ search: this.parentsSearch, page: this.parentsPage, limit: this.parentsLimit || PARENTS_PER_PAGE, status: this.parentsStatus });
        this.parents = res.parents;
        this.parentsTotal = res.total;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.parentsLoading = false;
      }
    },

    async createParent(payload: Payload) {
      try {
        const newParent = await adminRepository.createParent(payload);
        this.parents.unshift(newParent);
        this.parentsTotal += 1;
        return newParent;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async updateParent(parentId: number, payload: Payload) {
      try {
        const updatedParent = await adminRepository.updateParent(parentId, payload);
        const idx = this.parents.findIndex(p => p.parentId === parentId);
        if (idx !== -1) {
          this.parents[idx] = updatedParent;
        }
        return updatedParent;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async fetchClasses(params?: { search?: string; page?: number; academicYear?: string; limit?: number }) {
      this.classesLoading = true;
      if (params?.search !== undefined) this.classesSearch = params.search;
      if (params?.page !== undefined) this.classesPage = params.page;
      if (params?.academicYear !== undefined) this.classesYear = params.academicYear;
      if (params?.limit !== undefined) this.classesLimit = params.limit;
      try {
        const res = await adminRepository.getClasses({ search: this.classesSearch, page: this.classesPage, limit: this.classesLimit || CLASSES_PER_PAGE, academicYear: this.classesYear });
        this.classes = res.classes;
        this.classesTotal = res.total;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.classesLoading = false;
      }
    },

    async createClass(payload: Payload) {
      try {
        const newClass = await adminRepository.createClass(payload);
        this.classes.unshift(newClass);
        this.classesTotal += 1;
        return newClass;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async updateClass(classId: number, payload: Payload) {
      try {
        const updatedClass = await adminRepository.updateClass(classId, payload);
        const idx = this.classes.findIndex(c => c.classId === classId);
        if (idx !== -1) {
          this.classes[idx] = updatedClass;
        }
        return updatedClass;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async deleteClass(classId: number) {
      try {
        await adminRepository.deleteClass(classId);
        this.classes = this.classes.filter(c => c.classId !== classId);
        this.classesTotal -= 1;
      } catch (err) {
        this.error = getErrorMessage(err);
        throw err;
      }
    },

    async fetchAuditLogs(params?: { search?: string; userId?: string; entityType?: string; action?: string; page?: number; limit?: number }) {
      this.auditLogsLoading = true;
      if (params?.search !== undefined) this.auditLogsFilters.search = params.search;
      if (params?.userId !== undefined) this.auditLogsFilters.userId = params.userId;
      if (params?.entityType !== undefined) this.auditLogsFilters.entityType = params.entityType;
      if (params?.action !== undefined) this.auditLogsFilters.action = params.action;
      if (params?.page !== undefined) this.auditLogsPage = params.page;
      try {
        const res = await adminRepository.getAuditLogs({
          search: this.auditLogsFilters.search || undefined,
          userId: this.auditLogsFilters.userId || undefined,
          entityType: this.auditLogsFilters.entityType || undefined,
          action: this.auditLogsFilters.action || undefined,
          page: this.auditLogsPage,
          limit: params?.limit ?? 20,
        });
        this.auditLogs = res.logs;
        this.auditLogsTotal = res.total;
      } catch (err) {
        this.error = getErrorMessage(err);
      } finally {
        this.auditLogsLoading = false;
      }
    },
  },
});
