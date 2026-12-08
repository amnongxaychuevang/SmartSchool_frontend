<template>
  <div class="flex flex-col gap-4">
    <LoadingSpinner v-if="teacherStore.loadingSchedules" class="py-12" />
    <div v-else-if="!teacherStore.mySchedules.length" class="panel">
      <EmptyState icon="calendar" :title="$t('teacherPortal.no_schedule')" />
    </div>
    <WeeklySchedule v-else :slots="teacherStore.mySchedules" audience="teacher" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTeacherStore } from '../../application/stores/teacher';
import WeeklySchedule from '../../components/schedule/WeeklySchedule.vue';

definePageMeta({ layout: 'teacher' });

const { t } = useI18n();
useHead({ title: computed(() => `${t('teacherPortal.my_schedule')} — Teacher Portal`) });

const teacherStore = useTeacherStore();

onMounted(() => {
  teacherStore.fetchSchedules();
});
</script>
