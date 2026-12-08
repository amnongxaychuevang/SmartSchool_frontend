// Per-lesson attendance records, as the parent page and the admin report list them.
export type LessonStatus = 'present' | 'absent' | 'late' | 'excused';

export interface LessonRecord {
  id: number;
  date: string;
  /** "1970-01-01THH:MM:00.000Z" */
  periodStart: string;
  periodEnd: string | null;
  status: LessonStatus;
  note: string | null;
  student: { studentId: number; studentCode: string; fullNameEn: string; fullNameLo: string; photoUrl: string | null };
  class: { classId: number; classNameEn: string; classNameLo: string };
  subject: { subjectNameEn: string; subjectNameLo: string };
  teacher: { fullNameEn: string; fullNameLo: string } | null;
  /** The day's own status (gate taps / leave / morning register), if any. */
  day: { status: LessonStatus; firstCheckIn: string | null } | null;
}

export interface LessonPage {
  items: LessonRecord[];
  total: number;
  summary: Record<LessonStatus, number>;
}
