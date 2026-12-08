<template>
  <!-- The four attendance statuses as one row of buttons -->
  <div class="grid grid-cols-4 gap-1.5" role="radiogroup" :aria-label="`${$t('teacherPortal.status')} ${label}`">
    <button
      v-for="st in STATUSES"
      :key="st"
      type="button"
      role="radio"
      :aria-checked="modelValue === st"
      class="h-9 rounded-lg text-xs font-semibold ring-1 ring-inset transition-colors truncate px-1"
      :class="modelValue === st ? STATUS_ON[st] : 'bg-surface text-ink-muted ring-line hover:text-ink'"
      @click="emit('update:modelValue', st)"
    >{{ $t(`teacherPortal.${st}`) }}</button>
  </div>
</template>

<script setup lang="ts">
import type { AttendanceStatus } from '../../infrastructure/api/TeacherRepository';

withDefaults(defineProps<{ modelValue?: AttendanceStatus; label?: string }>(), { modelValue: 'present', label: '' });
const emit = defineEmits<{ 'update:modelValue': [AttendanceStatus] }>();

const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];
const STATUS_ON: Record<AttendanceStatus, string> = {
  present: 'bg-success-soft text-success ring-success/30',
  absent: 'bg-danger-soft text-danger ring-danger/30',
  late: 'bg-warning-soft text-warning ring-warning/30',
  excused: 'bg-primary-soft text-primary ring-primary/30',
};
</script>
