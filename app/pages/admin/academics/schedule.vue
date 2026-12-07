<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
      <SearchInput v-model="searchInput" class="w-full sm:w-80" :placeholder="$t('schedule_admin.search_placeholder')" />
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <AppSelect v-model.number="termId" class="input-field w-full sm:w-64" :aria-label="$t('schedule_admin.select_term')" :placeholder="$t('schedule_admin.select_term')" @change="onTermChange">
          <option v-for="term in terms" :key="term.termId" :value="term.termId">{{ term.academicYear }} · {{ locale === 'lo' ? term.termNameLo : term.termNameEn }}{{ term.status === 'active' ? ' ●' : '' }}</option>
        </AppSelect>
        <AppSelect v-model.number="classId" class="input-field w-full sm:w-52" :aria-label="$t('schedule_admin.select_class')" :placeholder="termClasses.length ? $t('schedule_admin.select_class') : $t('schedule_admin.no_classes')" @change="load">
          <option v-for="c in termClasses" :key="c.classId" :value="c.classId">{{ nameOf(c, 'className') }}</option>
        </AppSelect>
        <button :disabled="!classId || classSubjects.length === 0" class="ml-auto h-9 px-3.5 bg-teal-500 hover:bg-teal-400 !text-white text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors shadow-[0_4px_14px_rgba(20,184,166,0.25)] hover:shadow-[0_6px_20px_rgba(20,184,166,0.4)] disabled:opacity-50 disabled:shadow-none" @click="openModal()">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ $t('schedule_admin.add_slot') }}
        </button>
      </div>
    </div>

    <div v-if="classId && !loading && classSubjects.length === 0" class="glass-panel">
      <EmptyState icon="calendar" :title="$t('schedule_admin.no_subjects_yet')">
        <template #action>
          <NuxtLink to="/admin/academics/class-subjects" class="btn-primary">{{ $t('schedule_admin.assign_subjects') }}</NuxtLink>
        </template>
      </EmptyState>
    </div>

    <LoadingSpinner v-if="loading" />
    <div v-else-if="classId" class="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
      <div v-for="day in WEEK_DAYS" :key="day" class="glass-panel p-4 flex flex-col gap-3 min-h-[10rem]">
        <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wider">{{ dayName(day) }}</h3>
        <button
          v-for="s in slotsByDay(day)"
          :key="s.scheduleId"
          type="button"
          class="text-left p-3 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:border-teal-500/50 transition-colors"
          @click="openModal(s)"
        >
          <p class="text-xs font-mono text-teal-400">{{ hhmm(s.startTime) }}–{{ hhmm(s.endTime) }}</p>
          <p class="text-sm font-medium text-white">{{ nameOf(s.subject, 'subjectName') }}</p>
          <p class="text-xs text-slate-500">{{ s.teacher ? nameOf(s.teacher, 'fullName') : $t('schedule_admin.no_teacher') }}<span v-if="s.roomNumber"> · {{ s.roomNumber }}</span></p>
        </button>
        <p v-if="slotsByDay(day).length === 0" class="text-xs text-slate-600 italic">—</p>
      </div>
    </div>

    <ScheduleSlotModal :open="modal.open" :slot-data="modal.slotData" :class-subjects="classSubjects" @update:open="modal.open = $event" @saved="load" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import ScheduleSlotModal from '../../../components/admin/ScheduleSlotModal.vue';
import { academicsRepository, type AcademicTerm, type ClassSubject, type ScheduleSlot } from '../../../infrastructure/api/AcademicsRepository';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';

definePageMeta({ layout: 'admin' });
const { locale, t } = useI18n();
useHead({ title: () => t('nav.schedule') });

// Monday–Friday (dayOfWeek: 0 = Sunday).
const WEEK_DAYS = [1, 2, 3, 4, 5];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_LO = ['ອາທິດ', 'ຈັນ', 'ອັງຄານ', 'ພຸດ', 'ພະຫັດ', 'ສຸກ', 'ເສົາ'];
const dayName = (d: number) => (locale.value === 'lo' ? DAYS_LO[d] : DAYS_EN[d]) ?? String(d);

// Bilingual name picker: nameOf(x, 'subjectName') → x.subjectNameLo / x.subjectNameEn.
const nameOf = (obj: object, base: string) => {
  const o = obj as Record<string, string | undefined>;
  return (locale.value === 'lo' ? o[`${base}Lo`] : o[`${base}En`]) || o[`${base}En`] || '';
};
// A TIME value arrives as "1970-01-01THH:MM:00.000Z".
const hhmm = (iso: string) => iso.slice(11, 16);

type ClassOption = { classId: number; classNameEn: string; classNameLo: string; academicYear: string };
const terms = ref<AcademicTerm[]>([]);
const classes = ref<ClassOption[]>([]);
const termId = ref(0);
const classId = ref(0);
const classSubjects = ref<ClassSubject[]>([]);
const slots = ref<ScheduleSlot[]>([]);
const loading = ref(true);

const searchInput = ref('');
const searchLower = computed(() => searchInput.value.trim().toLowerCase());

const termClasses = computed(() => {
  const year = terms.value.find((t) => t.termId === termId.value)?.academicYear;
  return classes.value.filter((c) => !year || c.academicYear === year);
});
const slotsByDay = (day: number) => slots.value.filter((s) => {
  if (s.dayOfWeek !== day) return false;
  if (!searchLower.value) return true;
  const q = searchLower.value;
  return nameOf(s.subject, 'subjectName').toLowerCase().includes(q) ||
         (s.teacher && nameOf(s.teacher, 'fullName').toLowerCase().includes(q)) ||
         (s.roomNumber && s.roomNumber.toLowerCase().includes(q));
});

const load = async () => {
  if (!classId.value || !termId.value) return;
  loading.value = true;
  try {
    [classSubjects.value, slots.value] = await Promise.all([
      academicsRepository.getClassSubjects({ classId: classId.value, termId: termId.value }),
      academicsRepository.getSchedules({ classId: classId.value, termId: termId.value }),
    ]);
  } finally {
    loading.value = false;
  }
};

const onTermChange = () => {
  if (!termClasses.value.some((c) => c.classId === classId.value)) {
    classId.value = 0;
    slots.value = [];
    classSubjects.value = [];
  }
  load();
};

onMounted(async () => {
  try {
    const [t, c] = await Promise.all([academicsRepository.getTerms(), adminRepository.getAllClasses()]);
    terms.value = t;
    classes.value = c;
    termId.value = (t.find((x) => x.status === 'active') ?? t[0])?.termId ?? 0;
  } finally {
    loading.value = false;
  }
});

const modal = reactive({
  open: false,
  slotData: null as ScheduleSlot | null,
});

const openModal = (slot?: ScheduleSlot) => {
  modal.slotData = slot ?? null;
  modal.open = true;
};
</script>

<style scoped lang="postcss">
.field {
  @apply flex flex-col gap-1.5;
}
.field > span {
  @apply text-xs font-semibold text-slate-400 uppercase tracking-wider;
}
.filter-select {
  @apply px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:border-teal-500;
}
</style>
