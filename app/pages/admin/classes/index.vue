<template>
  <div class="flex flex-col gap-6">
    <!-- Header + Search -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
      <SearchInput v-model="searchInput" class="w-full sm:w-80" :placeholder="$t('classes.search_placeholder')" @input="handleSearch" @clear="clearSearch" />
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <AppSelect v-model="yearFilter" class="input-field w-full sm:w-44" :aria-label="$t('classes.all_years')" @change="handleFilter">
          <option v-for="y in ['', ...academicYears]" :key="y" :value="y">{{ y || $t('classes.all_years') }}</option>
        </AppSelect>

        <NuxtLink to="/admin/classes/create" class="ml-auto h-9 px-3.5 bg-teal-500 hover:bg-teal-400 !text-white text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors shadow-[0_4px_14px_rgba(20,184,166,0.25)] hover:shadow-[0_6px_20px_rgba(20,184,166,0.4)]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ $t('common.add') }}
        </NuxtLink>
      </div>
    </div>

    <!-- Table -->
    <div class="glass-panel overflow-x-auto">
      <LoadingSpinner v-if="adminStore.classesLoading" />

      <EmptyState v-else-if="adminStore.classes.length === 0" icon="building" :title="$t('classes.no_classes')" />

      <table v-else class="data-table w-full min-w-max">
        <thead>
          <tr>
            <th class="w-12 text-center">#</th>
            <th>{{ $t('nav.classes') }}</th>
            <th class="hidden md:table-cell">{{ $t('classes.grade_level') }}</th>
            <th class="hidden sm:table-cell">{{ $t('classes.academic_year') }}</th>
            <th class="hidden lg:table-cell">{{ $t('classes.homeroom_teacher') }}</th>
            <th class="text-right hidden sm:table-cell">{{ $t('classes.students') }}</th>
            <th class="text-right hidden xl:table-cell">{{ $t('classes.subjects') }}</th>
            <th class="text-right">{{ $t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-800/60">
          <tr
            v-for="(cls, i) in adminStore.classes"
            :key="cls.classId"
            class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
            <td class="text-center tnum text-ink-subtle">{{ (adminStore.classesPage - 1) * CLASSES_PER_PAGE + i + 1 }}</td>
            <td>
              <div class="flex items-center gap-3">
                <span class="w-9 h-9 shrink-0 rounded-lg bg-teal-500/15 text-teal-500 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                </span>
                <div class="flex flex-col leading-tight min-w-0">
                  <span class="text-sm font-medium text-white">{{ className(cls) }}</span>
                  <span class="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                    <span class="hidden sm:inline">{{ otherName(cls) }}</span>
                    <!-- Year and student columns are hidden on mobile -->
                    <span class="sm:hidden tnum">{{ cls.academicYear }} · {{ $t('classes.students_count', { count: studentCount(cls) }) }}</span>
                  </span>
                </div>
              </div>
            </td>
            <td class="text-xs text-slate-400 hidden md:table-cell whitespace-nowrap">{{ gradeLevel(cls) || '—' }}</td>
            <td class="text-xs text-slate-300 hidden sm:table-cell whitespace-nowrap tnum">{{ cls.academicYear }}</td>
            <td class="hidden lg:table-cell max-w-[180px]">
              <div v-if="cls.homeroomTeacher" class="flex items-center gap-2 min-w-0" :title="personName(cls.homeroomTeacher)">
                <PersonAvatar :name="personName(cls.homeroomTeacher)" :photo-url="cls.homeroomTeacher.avatarUrl" size="sm" />
                <span class="text-xs text-slate-300 truncate">{{ personName(cls.homeroomTeacher) }}</span>
              </div>
              <span v-else class="text-xs text-slate-500">{{ $t('classes.no_homeroom_teacher') }}</span>
            </td>
            <td class="text-xs text-slate-300 text-right hidden sm:table-cell tnum">{{ studentCount(cls) }}</td>
            <td class="text-xs text-slate-300 text-right hidden xl:table-cell tnum">{{ cls._count?.classSubjects ?? 0 }}</td>
            <td>
              <div class="flex items-center justify-end gap-2">
                <IconButton icon="edit" :label="$t('common.edit')" @click="navigateTo(`/admin/classes/create?id=${cls.classId}`)" />
                <!-- Only an empty class can be deleted (the server re-checks) -->
                <IconButton v-if="!studentCount(cls) && !cls._count?.classSubjects" icon="delete" :label="$t('common.delete')" :disabled="busyId === cls.classId" @click="confirmDelete(cls)" />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginationBar
      :loading="adminStore.classesLoading"
      :current-page="adminStore.classesPage"
      :total-pages="totalPages"
      :total="adminStore.classesTotal"
      :page-size="pageSize"
      @update:page="changePage"
      @update:page-size="changePageSize"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAdminStore, CLASSES_PER_PAGE } from '../../../application/stores/admin';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';
import type { SchoolClass } from '../../../domain/models/SchoolClass';

definePageMeta({ layout: 'admin' });

const adminStore = useAdminStore();
const { locale, t } = useI18n();
useHead({ title: () => `${t('classes.page_title')} — EduSmart Admin` });

const searchInput = ref(adminStore.classesSearch);
const yearFilter = ref(adminStore.classesYear);
const academicYears = ref<string[]>([]);
const pageSize = ref(CLASSES_PER_PAGE);
let searchTimeout: ReturnType<typeof setTimeout>;

const filters = () => ({ search: searchInput.value, academicYear: yearFilter.value });

// Names in the current UI language, the other language underneath.
const className = (c: SchoolClass) => (locale.value === 'lo' ? c.classNameLo || c.classNameEn : c.classNameEn || c.classNameLo);
const otherName = (c: SchoolClass) => (locale.value === 'lo' ? c.classNameEn : c.classNameLo);
const gradeLevel = (c: SchoolClass) => (locale.value === 'lo' ? c.gradeLevelLo || c.gradeLevelEn : c.gradeLevelEn || c.gradeLevelLo);
const personName = (p: { fullNameLo?: string; fullNameEn?: string }) =>
  (locale.value === 'lo' ? p.fullNameLo || p.fullNameEn : p.fullNameEn || p.fullNameLo) || '';
const studentCount = (c: SchoolClass) => c._count?.classStudents ?? 0;

const totalPages = computed(() => Math.ceil(adminStore.classesTotal / pageSize.value));

const changePage = (page: number) => {
  adminStore.fetchClasses({ ...filters(), page, limit: pageSize.value });
};

const changePageSize = (size: number) => {
  pageSize.value = size;
  adminStore.fetchClasses({ ...filters(), page: 1, limit: size });
};

onMounted(async () => {
  adminStore.fetchClasses();
  try {
    academicYears.value = await adminRepository.getClassAcademicYears();
  } catch {
    // The filter just shows "All years" without the list.
  }
});

const handleSearch = () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    adminStore.fetchClasses({ ...filters(), page: 1 });
  }, 400);
};

const clearSearch = () => {
  searchInput.value = '';
  handleSearch();
};

const handleFilter = () => {
  adminStore.fetchClasses({ ...filters(), page: 1, limit: pageSize.value });
};

// ── Delete ──
const busyId = ref<number | null>(null);
const dialog = useDialog();

const confirmDelete = (cls: SchoolClass) => {
  dialog.confirm({
    title: t('classes.delete_confirm_title'),
    message: t('classes.delete_confirm_msg', { name: className(cls) }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    successMessage: t('toast.deleted', { name: t('entity.class') }),
    onConfirm: async () => {
      busyId.value = cls.classId;
      try {
        await adminStore.deleteClass(cls.classId);
      } finally {
        busyId.value = null;
      }
    },
  });
};
</script>
