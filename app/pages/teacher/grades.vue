<template>
  <div class="flex flex-col gap-4" :class="isApp && sheet ? 'pb-20' : ''">
    <!-- Filters: search first, then which sheet (class, subject, grade type, month) -->
    <div class="flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('teacher_grades.search_ph')" :aria-label="$t('teacher_grades.search_ph')" />
      <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3">
        <AppSelect v-model="classId" class="input-field w-full sm:w-44" :aria-label="$t('teacherPortal.select_a_class')" @update:model-value="onClassChange">
          <option :value="0" disabled>{{ $t('teacherPortal.select_a_class') }}</option>
          <option v-for="c in myClasses" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
        </AppSelect>
        <AppSelect v-model="classSubjectId" class="input-field w-full sm:w-52" :aria-label="$t('teacherPortal.select_a_subject')">
          <option :value="0" disabled>{{ $t('teacherPortal.select_a_subject') }}</option>
          <option v-for="cs in subjectsForClass" :key="cs.id" :value="cs.id">{{ pick(cs.subject.subjectNameLo, cs.subject.subjectNameEn) }}</option>
        </AppSelect>
        <AppSelect v-model="gradeTypeId" class="input-field w-full sm:w-52" :aria-label="$t('teacher_grades.grade_type')">
          <option v-for="gt in gradeTypes" :key="gt.typeId" :value="gt.typeId">{{ pick(gt.typeNameLo, gt.typeNameEn) }}</option>
        </AppSelect>
        <MonthInput v-model="gradeMonth" class="w-full sm:w-48 tnum" :aria-label="$t('teacher_grades.month')" />
      </div>
    </div>

    <div v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ loadError }}</div>

    <div v-else-if="!classSubjectId && !loading" class="panel">
      <EmptyState icon="document" :title="$t('teacherPortal.select_class_subject_to_enter')" />
    </div>

    <LoadingSpinner v-else-if="loading" class="py-12" />

    <template v-else-if="sheet">
      <!-- Sheet bar: full mark, progress, save buttons -->
      <section v-if="!isApp" class="panel px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <div class="flex items-center gap-3 flex-wrap">
          <!-- Always out of 10 (Lao schools' scale) -->
          <span class="text-sm font-semibold text-ink">{{ $t('teacher_grades.max_score') }} <span class="tnum">{{ GRADE_MAX }}</span></span>
          <span class="text-sm text-ink-muted tnum">{{ $t('teacher_grades.entered', { n: enteredCount, total: sheet.students.length }) }}</span>
          <StatusBadge v-if="publishedCount" status="active" :label="$t('teacher_grades.n_published', { n: publishedCount })" />
          <StatusBadge v-if="draftCount" status="draft" :label="$t('teacher_grades.n_draft', { n: draftCount })" />
        </div>
        <div class="sm:ml-auto flex items-center gap-2">
          <button type="button" class="btn-secondary" :disabled="!!saving || !enteredCount" @click="save(false)">
            <span v-if="saving === 'draft'" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 21v-8H7v8M7 3v5h8M5 3h11l5 5v11a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /></svg>
            {{ $t('teacherPortal.save_draft') }}
          </button>
          <button type="button" class="btn-primary" :disabled="!!saving || !enteredCount" @click="save(true)">
            <span v-if="saving === 'publish'" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
            {{ $t('teacherPortal.save_and_publish') }}
          </button>
        </div>
      </section>

      <div v-if="!filtered.length" class="panel">
        <EmptyState :icon="search ? 'search' : 'users'" :title="search ? $t('common.empty') : $t('teacherPortal.no_students_in_class')" />
      </div>

      <!-- Computers: a table to type scores straight down -->
      <section v-else-if="!isApp" class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('teacherPortal.student_name') }}</th>
                <th>{{ $t('teacherPortal.student_code') }}</th>
                <th class="w-36">{{ $t('teacherPortal.score') }}</th>
                <th>{{ $t('teacher_grades.remarks') }}</th>
                <th>{{ $t('teacher_grades.col_status') }}</th>
                <th class="w-12"><span class="sr-only">{{ $t('report_card.document_title') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, i) in filtered" :key="s.studentId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                <td class="whitespace-nowrap">
                  <span class="flex items-center gap-2.5">
                    <PersonAvatar :name="studentName(s)" :photo-url="s.photoUrl" size="md" />
                    <span class="text-sm font-semibold text-ink">{{ studentName(s) }}</span>
                  </span>
                </td>
                <td class="whitespace-nowrap text-sm tnum text-ink-muted">{{ s.studentCode }}</td>
                <td>
                  <div class="flex items-center gap-1.5">
                    <NumberInput
                      v-model="scores[s.studentId]" :decimals="1" :min="GRADE_MIN" :max="GRADE_MAX"
                      class="input-field w-24 tnum text-center"
                      :class="overMax(s.studentId) ? '!border-danger text-danger' : ''"
                      :aria-label="`${$t('teacherPortal.score')} ${studentName(s)}`"
                    />
                    <span class="text-xs text-ink-subtle tnum">/{{ GRADE_MAX }}</span>
                  </div>
                </td>
                <td>
                  <input v-model="remarks[s.studentId]" type="text" maxlength="500" class="input-field w-full min-w-48" :placeholder="$t('teacher_grades.remarks_ph')" :aria-label="`${$t('teacher_grades.remarks')} ${studentName(s)}`">
                </td>
                <td class="whitespace-nowrap"><StatusBadge v-if="statusOf(s.studentId)" v-bind="statusOf(s.studentId)!" /></td>
                <td class="text-right">
                  <NuxtLink :to="`/teacher/students/${s.studentId}/report-card`" class="btn-secondary !px-0 w-9 h-9" :title="$t('report_card.document_title')" :aria-label="$t('report_card.document_title')">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Phones/tablets: one card per student -->
      <ul v-else class="flex flex-col gap-2.5">
        <li v-for="s in filtered" :key="s.studentId" class="panel p-3.5 flex flex-col gap-2.5">
          <div class="flex items-center gap-3">
            <PersonAvatar :name="studentName(s)" :photo-url="s.photoUrl" size="md" />
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-ink truncate">{{ studentName(s) }}</p>
              <StatusBadge v-if="statusOf(s.studentId)" class="mt-1" v-bind="statusOf(s.studentId)!" />
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <NumberInput
                v-model="scores[s.studentId]" :decimals="1" :min="GRADE_MIN" :max="GRADE_MAX"
                class="input-field w-20 tnum text-center font-semibold"
                :class="overMax(s.studentId) ? '!border-danger text-danger' : ''"
                :aria-label="`${$t('teacherPortal.score')} ${studentName(s)}`"
              />
              <span class="text-xs text-ink-subtle tnum">/{{ GRADE_MAX }}</span>
            </div>
          </div>
          <input v-model="remarks[s.studentId]" type="text" maxlength="500" class="input-field w-full text-sm" :placeholder="$t('teacher_grades.remarks_ph')" :aria-label="`${$t('teacher_grades.remarks')} ${studentName(s)}`">
        </li>
      </ul>

      <!-- Phones/tablets: save buttons stay above the tab bar -->
      <div v-if="isApp" class="fixed inset-x-0 bottom-[var(--tabbar-h)] z-30 bg-surface/95 backdrop-blur border-t border-line px-4 py-2.5 grid grid-cols-2 gap-2">
        <button type="button" class="btn-secondary w-full" :disabled="!!saving || !enteredCount" @click="save(false)">
          <span v-if="saving === 'draft'" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 21v-8H7v8M7 3v5h8M5 3h11l5 5v11a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /></svg>
          {{ $t('teacherPortal.save_draft') }}
        </button>
        <button type="button" class="btn-primary w-full" :disabled="!!saving || !enteredCount" @click="save(true)">
          <span v-if="saving === 'publish'" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ $t('teacherPortal.save_and_publish') }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAppMode } from '../../composables/useAppMode';
import { academicsRepository, type ClassSubject, type GradeSheet } from '../../infrastructure/api/AcademicsRepository';
import type { GradeType } from '../../domain/models/Academics';

definePageMeta({ layout: 'teacher' });

const { t, locale } = useI18n();
const dialog = useDialog();
const toast = useToast();
const isApp = useAppMode();
useHead({ title: computed(() => `${t('teacherPortal.student_grades')} — Teacher Portal`) });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
type SheetStudent = GradeSheet['students'][number];
const studentName = (s: SheetStudent) => pick(s.fullNameLo, s.fullNameEn);

// What this teacher teaches in the active term (the API only returns their own).
const myClassSubjects = ref<ClassSubject[]>([]);
const gradeTypes = ref<GradeType[]>([]);
const myClasses = computed(() => [...new Map(myClassSubjects.value.map((cs) => [cs.classId, cs.class])).values()]);
const subjectsForClass = computed(() => myClassSubjects.value.filter((cs) => cs.classId === classId.value));

// The sheet being edited: class subject + grade type + month.
const classId = ref(0);
const classSubjectId = ref(0);
const gradeTypeId = ref<number | null>(null);
const gradeMonth = ref(schoolToday().slice(0, 7));

const sheet = ref<GradeSheet | null>(null);
const loading = ref(true);
const loadError = ref('');
const saving = ref<'' | 'draft' | 'publish'>('');
const search = ref('');

// What the teacher types: studentId → score ('' = left blank) and remark.
const scores = ref<Record<number, number | string>>({});
const remarks = ref<Record<number, string>>({});


const existing = computed(() => new Map((sheet.value?.grades ?? []).map((g) => [g.studentId, g])));
const hasScore = (id: number) => scores.value[id] !== '' && scores.value[id] !== undefined && scores.value[id] !== null;
// Outside 1–10: shown in red and blocks saving.
const overMax = (id: number) => hasScore(id) && !isValidScore(Number(scores.value[id]));

const enteredCount = computed(() => (sheet.value?.students ?? []).filter((s) => hasScore(s.studentId)).length);
const publishedCount = computed(() => (sheet.value?.grades ?? []).filter((g) => g.isPublished).length);
const draftCount = computed(() => (sheet.value?.grades ?? []).filter((g) => !g.isPublished).length);

/** Published / draft / not entered yet, as StatusBadge props. */
const statusOf = (id: number) => {
  const g = existing.value.get(id);
  if (!g) return null; // nothing saved yet: the empty score box already says so
  return g.isPublished
    ? { status: 'active', label: t('teacher_grades.status_published') }
    : { status: 'draft', label: t('teacher_grades.status_draft') };
};

const filtered = computed(() => {
  const list = sheet.value?.students ?? [];
  const q = search.value.trim().toLowerCase();
  if (!q) return list;
  return list.filter((s) => [s.fullNameLo, s.fullNameEn, s.studentCode].filter(Boolean).join(' ').toLowerCase().includes(q));
});

function onClassChange() {
  classSubjectId.value = subjectsForClass.value[0]?.id ?? 0;
}

async function loadSheet() {
  sheet.value = null;
  loadError.value = '';
  if (!classSubjectId.value) return;
  loading.value = true;
  try {
    const data = await academicsRepository.getGradeSheet({ classSubjectId: classSubjectId.value, gradeTypeId: gradeTypeId.value, gradeMonth: gradeMonth.value || null });
    const nextScores: Record<number, number | string> = {};
    const nextRemarks: Record<number, string> = {};
    for (const s of data.students) {
      nextScores[s.studentId] = '';
      nextRemarks[s.studentId] = '';
    }
    for (const g of data.grades) {
      nextScores[g.studentId] = g.score === null ? '' : Number(g.score);
      nextRemarks[g.studentId] = g.remarks ?? '';
    }
    scores.value = nextScores;
    remarks.value = nextRemarks;
    sheet.value = data;
  } catch (err) {
    loadError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
}
watch([classSubjectId, gradeTypeId, gradeMonth], loadSheet);

/** publish: true = parents see these grades now; false = keep them as a draft. */
async function save(publish: boolean) {
  if (!sheet.value) return;
  if (sheet.value.students.some((s) => overMax(s.studentId))) {
    dialog.error(t('teacher_grades.score_out_of_range', { min: GRADE_MIN, max: GRADE_MAX }));
    return;
  }
  const entries = sheet.value.students
    .filter((s) => hasScore(s.studentId))
    .map((s) => ({ studentId: s.studentId, score: Number(scores.value[s.studentId]), remarks: remarks.value[s.studentId]?.trim() || null }));
  saving.value = publish ? 'publish' : 'draft';
  try {
    await academicsRepository.saveGradeSheet({
      classSubjectId: classSubjectId.value,
      gradeTypeId: gradeTypeId.value,
      gradeMonth: gradeMonth.value || null,
      maxScore: GRADE_MAX,
      isPublished: publish,
      entries,
    });
    toast.success(t(publish ? 'teacherPortal.grades_published' : 'teacherPortal.grades_saved_draft'));
    await loadSheet();
  } catch (err) {
    dialog.error(getErrorMessage(err, t('teacherPortal.grades_save_failed')));
  } finally {
    saving.value = '';
  }
}

onMounted(async () => {
  try {
    const [all, types] = await Promise.all([academicsRepository.getClassSubjects(), academicsRepository.getGradeTypes()]);
    myClassSubjects.value = all.filter((cs) => cs.term.status === 'active');
    gradeTypes.value = [...types.gradeTypes].sort((a, b) => a.typeId - b.typeId);
    gradeTypeId.value = gradeTypes.value[0]?.typeId ?? null;
    // Open the first class and subject straight away.
    classId.value = myClasses.value[0]?.classId ?? 0;
    onClassChange();
    if (!classSubjectId.value) loading.value = false;
  } catch (err) {
    loadError.value = getErrorMessage(err);
    loading.value = false;
  }
});
</script>
