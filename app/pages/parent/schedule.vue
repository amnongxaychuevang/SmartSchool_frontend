<template>
  <div class="flex flex-col gap-4">
    <!-- Filters: search first, then which child -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('parent_schedule.search_ph')" :aria-label="$t('parent_schedule.search_ph')" />
      <ChildSelect v-model="selectedChildId" @change="loadSchedule" />
    </div>

    <LoadingSpinner v-if="parentStore.loadingSchedule" class="py-12" />

    <div v-else-if="!filtered.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'calendar'" :title="search ? $t('common.empty') : $t('parentPortal.no_schedule')" />
    </div>

    <!-- The same week view as the teacher's, with the teacher's name on each lesson -->
    <WeeklySchedule v-else :slots="filtered" audience="student" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useParentStore } from '../../application/stores/parent';
import ChildSelect from '../../components/ChildSelect.vue';
import WeeklySchedule from '../../components/schedule/WeeklySchedule.vue';

const { t } = useI18n();

definePageMeta({ layout: 'parent' });
useHead({ title: computed(() => `${t('parentPortal.schedule')} — ${t('parentPortal.title')}`) });

const parentStore = useParentStore();
const selectedChildId = ref<number | null>(null);
const search = ref('');

const dayName = (d: number) => t(`week_schedule.day_${d}`);

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  const rows = parentStore.childSchedule;
  if (!q) return rows;
  return rows.filter((s) => [
    s.subject?.subjectNameLo, s.subject?.subjectNameEn, s.teacher?.fullNameLo, s.teacher?.fullNameEn, s.roomNumber, dayName(s.dayOfWeek),
  ].filter(Boolean).join(' ').toLowerCase().includes(q));
});

const loadSchedule = async () => {
  if (selectedChildId.value) await parentStore.fetchChildSchedule(selectedChildId.value);
};

onMounted(async () => {
  await parentStore.fetchChildren();
  selectedChildId.value = parentStore.children[0]?.studentId ?? null;
  await loadSchedule();
});
</script>
