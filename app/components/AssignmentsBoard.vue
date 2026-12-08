<template>
  <div class="flex flex-col gap-4 lg:gap-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div role="tablist" class="flex gap-6">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="when === tab.id"
          class="pb-3 text-sm font-semibold whitespace-nowrap transition-colors border-b-2"
          :class="when === tab.id ? 'border-teal-500 text-teal-600 dark:text-teal-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'"
          @click="when = tab.id; load(1)"
        >
          {{ tab.label }}
        </button>
      </div>
      <div class="flex items-center gap-3 mb-2">
        <AppSelect v-model="classFilter" class="input-field w-auto" :aria-label="$t('assignments.col_class')" @change="load(1)">
          <option :value="null">{{ $t('assignments.all_classes') }}</option>
          <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ className(c) }} · {{ c.academicYear }}</option>
        </AppSelect>
        <!-- Teacher app on a phone: a "+" in the app bar; admin and computers: this button -->
        <AppBarAction :label="$t('assignments.add')" @click="openForm()" />
      </div>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !rows.length" />
      <EmptyState v-else-if="!rows.length" :title="$t('assignments.empty')" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th>{{ $t('assignments.col_due') }}</th>
              <th>{{ $t('assignments.col_title') }}</th>
              <th>{{ $t('assignments.col_class') }}</th>
              <th>{{ $t('assignments.col_subject') }}</th>
              <th>{{ $t('assignments.col_by') }}</th>
              <th class="text-right">{{ $t('assignments.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in rows" :key="a.assignmentId">
              <td class="whitespace-nowrap">
                <p class="tnum font-semibold">{{ f.date(a.dueDate) }}</p>
                <p class="text-xs" :class="dueTone(a.dueDate)">{{ dueLabel(a.dueDate) }}</p>
              </td>
              <td class="max-w-sm">
                <p class="font-semibold whitespace-normal">{{ a.title }}</p>
                <p v-if="a.description" class="text-xs text-ink-muted line-clamp-2 whitespace-normal">{{ a.description }}</p>
              </td>
              <td>{{ className(a.class) }}</td>
              <td>{{ a.subject ? pick(a.subject.subjectNameLo, a.subject.subjectNameEn) : '—' }}</td>
              <td class="text-ink-muted">{{ a.creator ? pick(a.creator.fullNameLo, a.creator.fullNameEn) : '—' }}</td>
              <td class="text-right whitespace-nowrap">
                <button type="button" class="btn-primary text-xs px-2.5 py-1 mr-2 inline-flex items-center gap-1" @click="openSubmissions(a)">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  {{ $t('assignments.view_submissions') }}
                </button>
                <button type="button" class="btn-secondary text-xs px-2.5 py-1 mr-2" @click="openForm(a)">{{ $t('common.edit') }}</button>
                <button type="button" class="btn-danger text-xs px-2.5 py-1" @click="remove(a)">{{ $t('common.delete') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :loading="loading"
        :current-page="page"
        :total-pages="totalPages"
        :total="total"
        :page-size="pageSize"
        @update:page="load"
        @update:page-size="(size) => { pageSize = size; }"
      />
    </section>

    <AppModal :open="formOpen" :title="editingId ? $t('assignments.edit') : $t('assignments.add')" @update:open="formOpen = $event">
      <form class="flex flex-col gap-4" @submit.prevent="save">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField :label="$t('assignments.col_class')" required for="as-class">
            <AppSelect id="as-class" v-model="form.classId" class="input-field" required @change="loadSubjects">
              <option :value="null" disabled>{{ $t('assignments.select_class') }}</option>
              <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ className(c) }} · {{ c.academicYear }}</option>
            </AppSelect>
          </FormField>
          <FormField :label="$t('assignments.col_subject')" for="as-subject">
            <AppSelect id="as-subject" v-model="form.subjectId" class="input-field" :disabled="!form.classId">
              <option :value="null">—</option>
              <option v-for="s in subjects" :key="s.subjectId" :value="s.subjectId">{{ pick(s.subjectNameLo, s.subjectNameEn) }}</option>
            </AppSelect>
          </FormField>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField :label="$t('assignments.col_title')" required for="as-title">
            <input id="as-title" v-model.trim="form.title" type="text" class="input-field" required maxlength="200">
          </FormField>
          <FormField :label="$t('assignments.col_due')" required for="as-due">
            <DateInput id="as-due" v-model="form.dueDate" required />
          </FormField>
        </div>
        <div>
          <label for="as-desc" class="block mb-1.5 text-sm font-semibold">{{ $t('assignments.description') }}</label>
          <textarea id="as-desc" v-model.trim="form.description" class="input-field" rows="4" maxlength="5000" />
        </div>
        <p v-if="!editingId" class="text-xs text-ink-muted">{{ $t('assignments.notify_hint') }}</p>
        <div class="flex justify-end gap-3 pt-4 border-t border-line">
          <button type="button" class="btn-secondary" @click="formOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
          <button type="submit" class="btn-primary" :disabled="saving"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ saving ? $t('common.loading') : $t('common.save') }}</button>
        </div>
      </form>
    </AppModal>

    <!-- Submissions & Grading Modal -->
    <AppModal
      :open="submissionsOpen"
      :size="isApp ? 'md' : 'xl'"
      :title="currentAssignment ? `${currentAssignment.title} — ${$t('assignments.submissions_title')}` : $t('assignments.submissions_title')"
      @update:open="submissionsOpen = $event"
    >
      <div v-if="loadingSubmissions" class="py-8">
        <LoadingSpinner />
      </div>
      <div v-else-if="submissionsData" class="flex flex-col gap-4">
        <!-- Overview summary banner -->
        <div class="grid grid-cols-3 gap-3 p-3 rounded-lg bg-surface-subtle border border-line text-center">
          <div>
            <p class="text-xs text-ink-muted">{{ $t('assignments.col_class') }}</p>
            <p class="text-base font-bold">{{ submissionsData.totalStudents }}</p>
          </div>
          <div>
            <p class="text-xs text-ink-muted">{{ $t('assignments.submitted') }}</p>
            <p class="text-base font-bold text-teal-600">{{ submissionsData.submittedCount }}</p>
          </div>
          <div>
            <p class="text-xs text-ink-muted">{{ $t('assignments.graded') }}</p>
            <p class="text-base font-bold text-primary">{{ submissionsData.gradedCount }}</p>
          </div>
        </div>

        <!-- Computers: one table row per student, graded in place -->
        <div v-if="!isApp" class="max-h-[60vh] overflow-auto rounded-lg border border-line">
          <table class="data-table w-full">
            <thead class="sticky top-0 z-10">
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('assignments.col_student') }}</th>
                <th>{{ $t('common.status') }}</th>
                <th>{{ $t('assignments.col_file') }}</th>
                <th class="w-28">{{ $t('assignments.score') }}</th>
                <th>{{ $t('assignments.feedback') }}</th>
                <th class="text-right">{{ $t('common.actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in submissionsData.students" :key="item.student.studentId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                <td>
                  <span class="flex items-center gap-2.5 min-w-0">
                    <PersonAvatar :name="studentName(item.student)" :photo-url="item.student.photoUrl ?? undefined" size="xs" />
                    <span class="min-w-0">
                      <span class="block text-sm font-semibold text-ink truncate">{{ studentName(item.student) }}</span>
                      <span class="block text-[11px] text-ink-subtle font-mono">{{ item.student.studentCode }}</span>
                    </span>
                  </span>
                </td>
                <td class="whitespace-nowrap">
                  <span :class="SUBMISSION_BADGE[item.status]">{{ $t(`assignments.${item.status}`) }}</span>
                </td>
                <td class="whitespace-nowrap">
                  <a v-if="item.submission" :href="mediaUrl(item.submission.fileUrl) ?? undefined" target="_blank" class="text-xs font-semibold text-primary hover:underline">
                    {{ $t('assignments.view_file') }}
                  </a>
                  <span v-else class="text-ink-subtle">—</span>
                </td>
                <td>
                  <NumberInput
                    v-if="item.submission"
                    v-model="gradeForms[item.submission.submissionId]!.score" :decimals="1"
                    min="0"
                    :max="item.submission.maxScore || 100"
                    class="input-field text-sm py-1 w-24"
                    :placeholder="`0-${item.submission.maxScore || 100}`"
                    :aria-label="$t('assignments.score')"
                  />
                  <span v-else class="text-ink-subtle">—</span>
                </td>
                <td>
                  <input
                    v-if="item.submission"
                    v-model.trim="gradeForms[item.submission.submissionId]!.feedback"
                    type="text"
                    class="input-field text-sm py-1 min-w-[12rem]"
                    :placeholder="$t('assignments.feedback_ph')"
                    :aria-label="$t('assignments.feedback')"
                  >
                  <span v-else class="text-ink-subtle">—</span>
                </td>
                <td class="text-right">
                  <button
                    v-if="item.submission"
                    type="button"
                    class="btn-primary text-xs px-3 py-1.5 whitespace-nowrap"
                    :disabled="gradingId === item.submission.submissionId"
                    @click="saveGrade(item.submission.submissionId)"
                  >
                    {{ gradingId === item.submission.submissionId ? $t('common.loading') : $t('assignments.save_grade') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Phone app: the compact list -->
        <div v-else class="max-h-[60vh] overflow-y-auto divide-y divide-line pr-1">
          <div v-for="item in submissionsData.students" :key="item.student.studentId" class="py-3 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <PersonAvatar :name="studentName(item.student)" :photo-url="item.student.photoUrl ?? undefined" size="sm" />
                <div class="min-w-0">
                  <p class="text-sm font-semibold truncate">{{ studentName(item.student) }}</p>
                  <p class="text-xs text-ink-muted font-mono">{{ item.student.studentCode }}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span
                  class="badge text-xs px-2 py-0.5"
                  :class="{
                    'badge-success': item.status === 'graded',
                    'badge-info': item.status === 'submitted',
                    'badge-warning': item.status === 'late',
                    'badge-danger': item.status === 'missing'
                  }"
                >
                  {{ $t(`assignments.${item.status}`) }}
                  <template v-if="item.submission?.score !== null && item.submission?.score !== undefined">
                    : {{ item.submission.score }}/{{ item.submission.maxScore || 100 }}
                  </template>
                </span>
                <a
                  v-if="item.submission"
                  :href="mediaUrl(item.submission.fileUrl) ?? undefined"
                  target="_blank"
                  class="btn-secondary text-xs px-2 py-1 inline-flex items-center gap-1"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  {{ $t('assignments.view_file') }}
                </a>
              </div>
            </div>

            <!-- Grade Form / Feedback for submitted students -->
            <div v-if="item.submission" class="ml-9 p-3 rounded-lg bg-surface-subtle border border-line flex flex-col gap-2">
              <div class="flex flex-wrap items-center gap-3">
                <FormField v-slot="{ id }" class="w-28" :label="$t('assignments.score')">
                  <NumberInput
                    :id="id"
                    v-model="gradeForms[item.submission.submissionId]!.score" :decimals="1"
                    min="0"
                    :max="item.submission.maxScore || 100"
                    class="input-field text-sm py-1"
                    placeholder="0-100"
                  />
                </FormField>
                <FormField v-slot="{ id }" class="flex-1 min-w-[160px]" :label="$t('assignments.feedback')">
                  <input
                    :id="id"
                    v-model.trim="gradeForms[item.submission.submissionId]!.feedback"
                    type="text"
                    class="input-field text-sm py-1"
                    :placeholder="$t('assignments.feedback_ph')"
                  >
                </FormField>
                <div class="self-end">
                  <button
                    type="button"
                    class="btn-primary text-xs px-3 py-1.5"
                    :disabled="gradingId === item.submission.submissionId"
                    @click="saveGrade(item.submission.submissionId)"
                  >
                    {{ gradingId === item.submission.submissionId ? $t('common.loading') : $t('assignments.save_grade') }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import AppModal from './AppModal.vue';
import LoadingSpinner from './LoadingSpinner.vue';
import PersonAvatar from './PersonAvatar.vue';
import { useApiClient } from '../infrastructure/api/apiClient';
import type { ApiResponse } from '../infrastructure/api/types';

interface ClassOption { classId: number; classNameEn: string; classNameLo: string; academicYear?: string }
interface SubjectOption { subjectId: number; subjectNameEn: string; subjectNameLo: string }
interface AssignmentRow {
  assignmentId: number; title: string; description: string | null; dueDate: string; classId: number; subjectId: number | null;
  class: ClassOption; subject: SubjectOption | null; creator: { fullNameEn: string; fullNameLo: string } | null;
}

interface StudentInfo {
  studentId: number;
  studentCode: string;
  fullNameEn: string;
  fullNameLo: string;
  photoUrl: string | null;
  gender?: string | null;
}

interface SubmissionItem {
  submissionId: number;
  fileUrl: string;
  fileName: string | null;
  fileSize: number | null;
  submittedAt: string;
  status: string;
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  gradedBy: number | null;
  gradedAt: string | null;
  student: StudentInfo;
}

interface StudentSubmissionStatus {
  student: StudentInfo;
  submission: SubmissionItem | null;
  isSubmitted: boolean;
  status: 'submitted' | 'graded' | 'late' | 'missing';
}

interface SubmissionsResponse {
  assignment: { assignmentId: number; title: string; dueDate: string; classId: number };
  totalStudents: number;
  submittedCount: number;
  gradedCount: number;
  students: StudentSubmissionStatus[];
}

const { t, locale } = useI18n();
const f = useFormat();
const api = useApiClient();
const dialog = useDialog();
const toast = useToast();
const mediaUrl = useMediaUrl();

const rows = ref<AssignmentRow[]>([]);
const classes = ref<ClassOption[]>([]);
const subjects = ref<SubjectOption[]>([]);
const loading = ref(false);
const when = ref<'upcoming' | 'past'>('upcoming');
const classFilter = ref<number | null>(null);
const page = ref(1);
const pageSize = ref(15);
const total = ref(0);
const totalPages = ref(1);

// Submissions state
const submissionsOpen = ref(false);
const loadingSubmissions = ref(false);
const currentAssignment = ref<AssignmentRow | null>(null);
const submissionsData = ref<SubmissionsResponse | null>(null);
const gradeForms = reactive<Record<number, { score: number | null; feedback: string }>>({});
const gradingId = ref<number | null>(null);

const isApp = useAppMode();
const SUBMISSION_BADGE: Record<string, string> = { graded: 'badge-success', submitted: 'badge-info', late: 'badge-warning', missing: 'badge-danger' };
const studentName = (s: { fullNameEn: string; fullNameLo: string }) => (locale.value === 'lo' ? s.fullNameLo : s.fullNameEn) || s.fullNameEn;

const openSubmissions = async (a: AssignmentRow) => {
  currentAssignment.value = a;
  submissionsOpen.value = true;
  loadingSubmissions.value = true;
  try {
    const res = await api<ApiResponse<SubmissionsResponse>>(`/assignments/${a.assignmentId}/submissions`);
    submissionsData.value = res.data;
    for (const item of res.data.students) {
      if (item.submission) {
        gradeForms[item.submission.submissionId] = {
          score: item.submission.score !== null ? Number(item.submission.score) : null,
          feedback: item.submission.feedback || '',
        };
      }
    }
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loadingSubmissions.value = false;
  }
};

const saveGrade = async (submissionId: number) => {
  const form = gradeForms[submissionId];
  if (!form || form.score === null || isNaN(form.score)) {
    dialog.error(t('assignments.score') + ' required');
    return;
  }
  gradingId.value = submissionId;
  try {
    await api(`/assignments/submissions/${submissionId}/grade`, {
      method: 'PUT',
      body: {
        score: form.score,
        feedback: form.feedback || null,
      },
    });
    // Refresh submissions
    if (currentAssignment.value) {
      const res = await api<ApiResponse<SubmissionsResponse>>(`/assignments/${currentAssignment.value.assignmentId}/submissions`);
      submissionsData.value = res.data;
    }
    toast.success(t('toast.saved', { name: t('entity.score') }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    gradingId.value = null;
  }
};

const tabs = computed(() => [
  { id: 'upcoming' as const, label: t('assignments.tab_upcoming') },
  { id: 'past' as const, label: t('assignments.tab_past') },
]);

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const className = (c: ClassOption) => pick(c.classNameLo, c.classNameEn);

// Whole days from today to the due date, on this device's calendar.
const daysLeft = (due: string) => {
  const d = new Date(due.slice(0, 10) + 'T00:00:00');
  const today = new Date(new Date().toDateString());
  return Math.round((d.getTime() - today.getTime()) / 86400000);
};
const dueLabel = (due: string) => {
  const n = daysLeft(due);
  if (n < 0) return t('assignments.overdue_by', { count: -n });
  if (n === 0) return t('assignments.due_today');
  return t('assignments.due_in', { count: n });
};
const dueTone = (due: string) => {
  const n = daysLeft(due);
  return n < 0 ? 'text-ink-subtle' : n <= 1 ? 'text-danger font-semibold' : 'text-ink-muted';
};

const load = async (toPage = 1) => {
  loading.value = true;
  try {
    const query = new URLSearchParams({ when: when.value, page: String(toPage), limit: String(pageSize.value) });
    if (classFilter.value) query.set('classId', String(classFilter.value));
    const res = await api<ApiResponse<AssignmentRow[]>>(`/assignments?${query}`);
    rows.value = res.data;
    page.value = res.meta?.page ?? toPage;
    total.value = res.meta?.total ?? res.data.length;
    totalPages.value = res.meta?.totalPages ?? 1;
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
};

// ── Form ──
const formOpen = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = reactive({ classId: null as number | null, subjectId: null as number | null, title: '', description: '', dueDate: '' });

const loadSubjects = async () => {
  subjects.value = [];
  if (!form.classId) return;
  try {
    const res = await api<ApiResponse<{ classSubjects: { subject: SubjectOption }[] }>>(`/class-subjects?classId=${form.classId}`);
    const seen = new Map<number, SubjectOption>();
    for (const cs of res.data.classSubjects) seen.set(cs.subject.subjectId, cs.subject);
    subjects.value = [...seen.values()];
    if (form.subjectId && !seen.has(form.subjectId)) form.subjectId = null;
  } catch {
    subjects.value = [];
  }
};

const openForm = (a?: AssignmentRow) => {
  editingId.value = a?.assignmentId ?? null;
  form.classId = a?.classId ?? classFilter.value ?? classes.value[0]?.classId ?? null;
  form.subjectId = a?.subjectId ?? null;
  form.title = a?.title ?? '';
  form.description = a?.description ?? '';
  form.dueDate = a ? a.dueDate.slice(0, 10) : new Date(Date.now() + 86400000).toLocaleDateString('en-CA');
  formOpen.value = true;
  loadSubjects();
};

const save = async () => {
  saving.value = true;
  try {
    const body = { ...form, description: form.description || null };
    if (editingId.value) {
      await api(`/assignments/${editingId.value}`, { method: 'PUT', body });
    } else {
      await api('/assignments', { method: 'POST', body });
    }
    formOpen.value = false;
    await load(editingId.value ? page.value : 1);
    toast.success(t(editingId.value ? 'toast.updated' : 'toast.created', { name: t('entity.assignment') }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
};

const remove = (a: AssignmentRow) => {
  dialog.confirm({
    message: t('assignments.confirm_delete', { title: a.title }),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.assignment') }),
    onConfirm: async () => {
      await api(`/assignments/${a.assignmentId}`, { method: 'DELETE' });
      await load(page.value);
    },
  });
};

onMounted(async () => {
  try {
    const res = await api<ApiResponse<ClassOption[]>>('/classes/all');
    classes.value = res.data;
  } catch {
    classes.value = [];
  }
  await load(1);
});
</script>
