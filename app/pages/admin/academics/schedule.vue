<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="searchInput" class="w-full sm:w-80" :placeholder="$t('schedule_admin.search_placeholder')" />
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <AppSelect v-model.number="termId" :clearable="false" class="input-field w-full sm:w-64" :aria-label="$t('schedule_admin.select_term')" :placeholder="$t('schedule_admin.select_term')" @change="onTermChange">
          <option v-for="term in terms" :key="term.termId" :value="term.termId">{{ term.academicYear }} · {{ locale === 'lo' ? term.termNameLo : term.termNameEn }}{{ term.status === 'active' ? ' ●' : '' }}</option>
        </AppSelect>
        <AppSelect v-model.number="classId" class="input-field w-full sm:w-52" :aria-label="$t('schedule_admin.select_class')" :placeholder="termClasses.length ? $t('schedule_admin.select_class') : $t('schedule_admin.no_classes')" @change="load">
          <option v-for="c in termClasses" :key="c.classId" :value="c.classId">{{ nameOf(c, 'className') }}</option>
        </AppSelect>
        <button :disabled="!classId || classSubjects.length === 0" class="btn-primary ml-auto" @click="openModal()">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ $t('schedule_admin.add_slot') }}
        </button>
      </div>
    </div>

    <div v-if="classId && !loading && classSubjects.length === 0" class="panel">
      <EmptyState icon="calendar" :title="$t('schedule_admin.no_subjects_yet')">
        <template #action>
          <NuxtLink to="/admin/academics/class-subjects" class="btn-primary">{{ $t('schedule_admin.assign_subjects') }}</NuxtLink>
        </template>
      </EmptyState>
    </div>

    <LoadingSpinner v-if="loading" class="py-12" />
    <div v-else-if="!classId" class="panel">
      <EmptyState icon="calendar" :title="$t('schedule_admin.select_class')" />
    </div>
    <div v-else-if="searchLower && !filteredSlots.length" class="panel">
      <EmptyState icon="search" :title="$t('common.empty')" />
    </div>
    <!-- The same week view as the teacher's and parent's; a lesson opens its editor -->
    <WeeklySchedule v-else-if="classSubjects.length" :slots="filteredSlots" audience="admin" editable @select="openModal" />

    <ScheduleSlotModal :open="modal.open" :slot-data="modal.slotData" :class-subjects="classSubjects" @update:open="modal.open = $event" @saved="load" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import ScheduleSlotModal from '../../../components/admin/ScheduleSlotModal.vue';
import WeeklySchedule from '../../../components/schedule/WeeklySchedule.vue';
import { academicsRepository, type AcademicTerm, type ClassSubject, type ScheduleSlot } from '../../../infrastructure/api/AcademicsRepository';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';

definePageMeta({ layout: 'admin' });
const { locale, t } = useI18n();
useHead({ title: () => t('nav.schedule') });


// Bilingual name picker: nameOf(x, 'subjectName') → x.subjectNameLo / x.subjectNameEn.
const nameOf = (obj: object, base: string) => {
  const o = obj as Record<string, string | undefined>;
  return (locale.value === 'lo' ? o[`${base}Lo`] : o[`${base}En`]) || o[`${base}En`] || '';
};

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
// Search: subject, teacher, room or weekday.
const filteredSlots = computed(() => {
  const q = searchLower.value;
  if (!q) return slots.value;
  return slots.value.filter((s) => [
    nameOf(s.subject, 'subjectName'), s.teacher ? nameOf(s.teacher, 'fullName') : '', s.roomNumber, t(`week_schedule.day_${s.dayOfWeek}`),
  ].filter(Boolean).join(' ').toLowerCase().includes(q));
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

