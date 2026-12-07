<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
      <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 flex-1">
        <SearchInput v-model="searchInput" class="w-full sm:w-80" :placeholder="$t('common.search')" @input="handleSearch" @clear="handleSearch()" />
        <!-- Month Filter -->
        <div class="relative z-50">
          <input
            v-model="monthFilter"
            type="month"
            class="h-9 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 dark:text-slate-400 text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-600"
            @change="handleFilter"
          >
        </div>

        <AppSelect v-model="classFilter" class="input-field w-full sm:w-52" :aria-label="$t('grades_admin.all_classes')" @change="handleFilter">
          <option value="">{{ $t('grades_admin.all_classes') }}</option>
          <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ className(c) }}</option>
        </AppSelect>

        <AppSelect v-model="subjectFilter" class="input-field w-full sm:w-52" :aria-label="$t('grades_admin.all_subjects')" @change="handleFilter">
          <option value="">{{ $t('grades_admin.all_subjects') }}</option>
          <option v-for="s in academicsStore.subjects" :key="s.subjectId" :value="s.subjectId">{{ subjectName(s) }}</option>
        </AppSelect>

      </div>
      <div class="flex items-center gap-3 w-full sm:w-auto">
        <button type="button" class="w-full sm:w-auto justify-center h-9 px-3.5 bg-teal-500 hover:bg-teal-600 dark:hover:bg-teal-400 !text-white text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors shadow-[0_4px_14px_rgba(20,184,166,0.25)] hover:shadow-[0_6px_20px_rgba(20,184,166,0.4)] disabled:opacity-50 disabled:shadow-none" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
          {{ $t('grades_admin.add') }}
        </button>
      </div>
    </div>

    <div v-if="academicsStore.gradesLoading" class="glass-panel p-12 flex justify-center">
      <LoadingSpinner />
    </div>
    <div v-else-if="!academicsStore.grades.length" class="glass-panel">
      <EmptyState icon="document" :title="$t('grades_admin.empty')" />
    </div>
    <div v-else class="glass-panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('grades_admin.col_student') }}</th>
              <th>{{ $t('grades_admin.col_class') }}</th>
              <th>{{ $t('grades_admin.col_subject') }}</th>
              <th>{{ $t('grades_admin.col_type') }}</th>
              <th>{{ $t('grades_admin.col_month') }}</th>
              <th class="text-right">{{ $t('grades_admin.col_score') }}</th>
              <th>{{ $t('grades_admin.col_published') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800/60">
            <tr v-for="(grade, index) in academicsStore.grades" :key="grade.gradeId" class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
              <td class="text-xs text-slate-500 dark:text-slate-400 text-center tnum whitespace-nowrap">{{ (academicsStore.gradesPage - 1) * 10 + index + 1 }}</td>
              <td class="whitespace-nowrap">
                <div class="flex items-center gap-2.5">
                  <PersonAvatar :name="personName(grade.student)" :photo-url="grade.student && grade.student.photoUrl" size="xs" />
                  <div class="flex flex-col leading-tight">
                    <span class="text-xs font-semibold text-slate-900 dark:text-white">{{ personName(grade.student) }}</span>
                    <span class="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{{ grade.student && grade.student.studentCode }}</span>
                  </div>
                </div>
              </td>
              <td class="text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">{{ grade.class ? className(grade.class) : '—' }}</td>
              <td class="text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">{{ grade.subject ? subjectName(grade.subject) : '—' }}</td>
              <td class="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{{ grade.gradeType ? (locale === 'lo' ? grade.gradeType.typeNameLo : grade.gradeType.typeNameEn) : '—' }}</td>
              <td class="text-xs text-slate-500 dark:text-slate-400 tnum whitespace-nowrap">{{ grade.gradeMonth || '—' }}</td>
              <td class="text-right tnum whitespace-nowrap">
                <span class="text-xs font-semibold text-slate-900 dark:text-white">{{ f.number(grade.score, 2) }}</span>
                <span class="text-[10px] text-slate-500 dark:text-slate-400"> / {{ f.number(grade.maxScore, 2) }}</span>
              </td>
              <td class="align-middle whitespace-nowrap">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium" :class="grade.isPublished ? 'bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-400 ring-1 ring-inset ring-teal-600/20 dark:ring-teal-500/20' : 'bg-slate-50 dark:bg-slate-500/10 text-slate-700 dark:text-slate-400 ring-1 ring-inset ring-slate-600/20 dark:ring-slate-500/20'">
                  <div class="w-1.5 h-1.5 rounded-full mr-1.5" :class="grade.isPublished ? 'bg-teal-500' : 'bg-slate-400'" />
                  {{ grade.isPublished ? $t('grades_admin.col_published') : $t('grades_admin.draft') }}
                </span>
              </td>
              <td class="align-middle text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" size="sm" @click="openEdit(grade)" />
                  <IconButton icon="delete" :label="$t('common.delete')" size="sm" @click="openDelete(grade)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    
    <!-- Pagination -->
    <PaginationBar
      :loading="academicsStore.gradesLoading"
      :current-page="academicsStore.gradesPage"
      :total-pages="totalPages"
      :total="academicsStore.gradesTotal"
      :page-size="GRADES_PER_PAGE"
      @update:page="changePage"
    />

    <GradeFormModal
      :open="modal.open"
      :grade="modal.grade"
      :classes="classes"
      @update:open="modal.open = $event"
    />

    <ConfirmDialog
      :open="del.open"
      tone="danger"
      :title="$t('grades_admin.delete_title')"
      :message="del.grade ? $t('grades_admin.delete_msg', { subject: del.grade.subject ? subjectName(del.grade.subject) : '', name: personName(del.grade.student) }) : ''"
      :confirm-label="$t('common.delete')"
      :busy="del.busy"
      :error="del.error"
      @update:open="del.open = $event"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { Grade } from '../../../domain/models/Academics';
import type { SchoolClass } from '../../../domain/models/SchoolClass';
import { ref, reactive, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAcademicsStore, GRADES_PER_PAGE } from '../../../application/stores/academics';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';

import PersonAvatar from '../../../components/PersonAvatar.vue';
import GradeFormModal from '../../../components/admin/GradeFormModal.vue';
import ConfirmDialog from '../../../components/ConfirmDialog.vue';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import { useFormat } from '../../../composables/useFormat';

definePageMeta({ layout: 'admin' });

const { t, locale } = useI18n();
const toast = useToast();
const f = useFormat();
useHead({ title: () => t('grades_admin.title') });

const academicsStore = useAcademicsStore();
const classes = ref<SchoolClass[]>([]);
const searchInput = ref('');
let searchTimeout: ReturnType<typeof setTimeout>;
const classFilter = ref<number | ''>('');
const subjectFilter = ref<number | ''>('');

const getDefaultMonth = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const monthFilter = ref(getDefaultMonth());

const totalPages = computed(() => Math.ceil(academicsStore.gradesTotal / GRADES_PER_PAGE));

type Named = { fullNameEn: string; fullNameLo: string } | null | undefined;
const personName = (p: Named) => (p ? (locale.value === 'lo' ? p.fullNameLo : p.fullNameEn) || p.fullNameEn : '—');
const className = (c: { classNameEn: string; classNameLo: string }) => (locale.value === 'lo' ? c.classNameLo : c.classNameEn) || c.classNameEn;
const subjectName = (s: { subjectNameEn: string; subjectNameLo: string }) => (locale.value === 'lo' ? s.subjectNameLo : s.subjectNameEn) || s.subjectNameEn;

onMounted(async () => {
  academicsStore.fetchSubjects({ limit: 200 });
  academicsStore.fetchGrades({ gradeMonth: monthFilter.value });
  academicsStore.fetchGradeTypes();
  classes.value = (await adminRepository.getClasses({ limit: 200 })).classes;
});

const filters = () => ({
  classId: classFilter.value || undefined,
  subjectId: subjectFilter.value || undefined,
  gradeMonth: monthFilter.value || undefined,
});

const handleSearch = () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    academicsStore.gradesSearch = searchInput.value;
    academicsStore.fetchGrades({ ...filters(), page: 1 });
  }, 400);
};

const handleFilter = () => academicsStore.fetchGrades({ ...filters(), page: 1 });
const changePage = (page: number) => academicsStore.fetchGrades({ ...filters(), page });

// ── Add / edit ──
const modal = reactive({ open: false, grade: null as Grade | null });

const openCreate = () => Object.assign(modal, { open: true, grade: null });
const openEdit = (g: Grade) => Object.assign(modal, { open: true, grade: g });

// ── Delete ──
const del = reactive({ open: false, busy: false, error: '', grade: null as Grade | null });
const openDelete = (g: Grade) => Object.assign(del, { open: true, busy: false, error: '', grade: g });
async function handleDelete() {
  if (!del.grade) return;
  del.busy = true;
  del.error = '';
  try {
    await academicsStore.deleteGrade(del.grade.gradeId);
    del.open = false;
    toast.success(t('toast.deleted', { name: t('entity.grade') }));
  } catch (err) {
    del.error = getErrorMessage(err, t('common.error'));
  } finally {
    del.busy = false;
  }
}
</script>
