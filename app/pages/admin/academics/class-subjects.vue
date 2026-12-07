<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col sm:flex-row sm:items-start gap-4">
      <SearchInput v-model="searchQuery" class="w-full sm:w-80" :placeholder="$t('classes.search_subjects')" />
      <div
        class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 flex-1"
      >
        <!-- Term Filter -->
        <AppSelect
          v-model.number="termId"
          class="input-field w-full sm:w-auto min-w-[180px]"
          :aria-label="$t('academic_terms.title')"
          @change="fetchRows"
        >
          <option v-for="term in terms" :key="term.termId" :value="term.termId">
            {{ term.academicYear }} · {{ locale === "lo" ? term.termNameLo : term.termNameEn }}{{ term.status === "active" ? " ●" : "" }}
          </option>
        </AppSelect>

        <!-- Class Filter -->
        <AppSelect
          v-model.number="classFilter"
          class="input-field w-full sm:w-auto min-w-[140px]"
          :aria-label="$t('common.class')"
          @change="fetchRows"
        >
          <option :value="0">{{ $t("classes.all_classes") }}</option>
          <option v-for="c in classes" :key="c.classId" :value="c.classId">
            {{ className(c) }}
          </option>
        </AppSelect>

        <button
          :disabled="!termId"
          class="sm:ml-auto w-full sm:w-auto justify-center h-9 px-3.5 bg-teal-500 hover:bg-teal-600 dark:hover:bg-teal-400 !text-white text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors shadow-[0_4px_14px_rgba(20,184,166,0.25)] hover:shadow-[0_6px_20px_rgba(20,184,166,0.4)] disabled:opacity-50 disabled:shadow-none"
          @click="modalOpen = true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
          {{ $t("classes.assign_subject") }}
        </button>
      </div>
    </div>

    <div
      v-if="!loading && terms.length === 0"
      class="glass-panel p-8 text-center text-slate-500 dark:text-slate-400 dark:text-slate-400 text-sm"
    >
      {{ $t("classes.create_term_first") }}
      <NuxtLink
        to="/admin/settings/academic-terms"
        class="text-teal-500 font-medium hover:underline ml-1"
        >{{ $t("classes.academic_terms_link") }}</NuxtLink
      >
    </div>

    <div v-else class="glass-panel overflow-x-auto">
      <LoadingSpinner v-if="loading" />
      <div
        v-else-if="filteredRows.length === 0"
        class="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-12 w-12 mb-3 opacity-40"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
          />
        </svg>
        <p class="text-sm">{{ $t("classes.no_subjects_assigned") }}</p>
      </div>
      <table v-else class="data-table w-full min-w-max">
        <thead>
          <tr>
            <th class="w-12 text-center">#</th>
            <th>{{ $t("common.class") }}</th>
            <th>{{ locale === "lo" ? "ພາກຮຽນ" : "Term" }}</th>
            <th>{{ locale === "lo" ? "ສົກຮຽນ" : "Academic Year" }}</th>
            <th>{{ $t("classes.subject") }}</th>
            <th>{{ $t("classes.teacher") }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
          <tr
            v-for="(row, index) in paginatedRows"
            :key="row.id"
            class="hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <td
              class="text-sm text-slate-500 dark:text-slate-400 !text-center align-middle"
            >
              {{ (currentPage - 1) * itemsPerPage + index + 1 }}
            </td>
            <td class="align-middle">
              <span
                class="text-sm text-slate-900 dark:text-white font-semibold"
                >{{ className(row.class) }}</span
              >
            </td>
            <td
              class="align-middle text-sm text-slate-700 dark:text-slate-300"
            >
              <span v-if="row.term">{{
                locale === "lo" ? row.term.termNameLo : row.term.termNameEn
              }}</span>
            </td>
            <td
              class="align-middle text-sm text-slate-700 dark:text-slate-300"
            >
              <span v-if="row.term">{{ row.term.academicYear }}</span>
            </td>
            <td
              class="text-sm text-slate-700 dark:text-slate-300 font-medium align-middle"
            >
              {{
                locale === "lo"
                  ? row.subject.subjectNameLo
                  : row.subject.subjectNameEn
              }}
            </td>
            <td class="align-middle">
              <!-- Changing the teacher saves immediately. -->
              <AppSelect
                :value="row.teacherId ?? 0"
                class="input-field !h-8 !py-0 text-xs max-w-[200px]"
                :aria-label="$t('classes.teacher')"
                @change="changeTeacher(row, Number(($event.target as HTMLSelectElement).value))"
              >
                <option :value="0">{{ $t("classes.no_teacher") }}</option>
                <option v-for="teacher in teachers" :key="teacher.userId" :value="teacher.userId">
                  {{ personName(teacher) }}
                </option>
              </AppSelect>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginationBar
      v-if="!loading && terms.length > 0 && filteredRows.length > 0"
      :loading="loading"
      :current-page="currentPage"
      :total-pages="totalPages"
      :total="filteredRows.length"
      :page-size="itemsPerPage"
      @update:page="(p) => (currentPage = p)"
      @update:page-size="(s) => { itemsPerPage = s; currentPage = 1; }"
    />

    <AdminAssignSubjectModal
      v-model="modalOpen"
      :term-id="termId"
      :initial-class-id="classFilter"
      :term-classes="termClasses"
      :subjects="subjects"
      :teachers="teachers"
      @saved="fetchRows"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import {
  academicsRepository,
  type AcademicTerm,
  type ClassSubject,
} from "../../../infrastructure/api/AcademicsRepository";
import { adminRepository } from "../../../infrastructure/api/AdminRepository";
import type { TeacherOption } from "../../../domain/models/SchoolClass";

definePageMeta({ layout: "admin" });

const { locale, t } = useI18n();
useHead({ title: () => t('nav.classSubjects') });
const dialog = useDialog();
const toast = useToast();

type Named = { fullNameEn: string; fullNameLo: string };
type ClassOption = {
  classId: number;
  classNameEn: string;
  classNameLo: string;
  academicYear: string;
};
type SubjectOption = {
  subjectId: number;
  subjectCode: string | null;
  subjectNameEn: string;
  subjectNameLo: string;
};

const personName = (p?: Named | null) =>
  p
    ? (locale.value === "lo" ? p.fullNameLo : p.fullNameEn) || p.fullNameEn
    : "—";
const className = (c: Pick<ClassOption, "classNameEn" | "classNameLo">) =>
  (locale.value === "lo" ? c.classNameLo : c.classNameEn) || c.classNameEn;
const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ||
  (err instanceof Error && err.message) ||
  fallback;

const terms = ref<AcademicTerm[]>([]);
const classes = ref<ClassOption[]>([]);
const subjects = ref<SubjectOption[]>([]);
const teachers = ref<TeacherOption[]>([]);
const rows = ref<ClassSubject[]>([]);
const termId = ref(0);
const classFilter = ref(0);
const loading = ref(true);

const searchQuery = ref("");
const currentPage = ref(1);
const itemsPerPage = ref(15);

const filteredRows = computed(() => {
  if (!searchQuery.value) return rows.value;
  const lowerQuery = searchQuery.value.toLowerCase();
  return rows.value.filter((row) => {
    const code = row.subject.subjectCode?.toLowerCase() || "";
    const nameEn = row.subject.subjectNameEn.toLowerCase();
    const nameLo = row.subject.subjectNameLo.toLowerCase();
    const teacherEn = row.teacher?.fullNameEn.toLowerCase() || "";
    const teacherLo = row.teacher?.fullNameLo.toLowerCase() || "";
    return (
      code.includes(lowerQuery) ||
      nameEn.includes(lowerQuery) ||
      nameLo.includes(lowerQuery) ||
      teacherEn.includes(lowerQuery) ||
      teacherLo.includes(lowerQuery)
    );
  });
});

const totalPages = computed(
  () => Math.ceil(filteredRows.value.length / itemsPerPage.value) || 1,
);

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value;
  const end = start + itemsPerPage.value;
  return filteredRows.value.slice(start, end);
});

// Reset page when search or filters change
watch([searchQuery, classFilter, termId], () => {
  currentPage.value = 1;
});

// Only classes of the selected term's academic year can take its subjects.
const termClasses = computed(() => {
  const year = terms.value.find((t) => t.termId === termId.value)?.academicYear;
  return classes.value.filter((c) => !year || c.academicYear === year);
});

const fetchRows = async () => {
  if (!termId.value) return;
  loading.value = true;
  try {
    rows.value = await academicsRepository.getClassSubjects({
      termId: termId.value,
      classId: classFilter.value || undefined,
    });
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  try {
    const [t, c, s, te] = await Promise.all([
      academicsRepository.getTerms(),
      adminRepository.getAllClasses(),
      academicsRepository.getAllSubjects(),
      adminRepository.getTeacherOptions(),
    ]);
    terms.value = t;
    classes.value = c;
    subjects.value = s.filter(
      (x: SubjectOption & { isActive?: boolean }) => x.isActive !== false,
    );
    teachers.value = te;
    termId.value = (t.find((x) => x.status === "active") ?? t[0])?.termId ?? 0;
  } finally {
    loading.value = false;
  }
  await fetchRows();
});

const modalOpen = ref(false);

const changeTeacher = async (row: ClassSubject, teacherId: number) => {
  try {
    const updated = await academicsRepository.setClassSubjectTeacher(
      row.id,
      teacherId || null,
    );
    Object.assign(row, updated);
    toast.success(t('toast.updated', { name: t('entity.subject_teacher') }));
  } catch (err) {
    dialog.error(errorMessage(err, "Failed to change teacher"));
    await fetchRows();
  }
};
</script>

