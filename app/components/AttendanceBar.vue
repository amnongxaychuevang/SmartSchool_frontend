<template>
  <!-- A month of school days as one thin bar split by status (present / late / absent / leave),
       with a small legend. Thin on purpose: it reads at a glance on a phone without a chart. -->
  <div>
    <div
      class="flex h-2 w-full overflow-hidden rounded-full bg-surface-2"
      role="img"
      :aria-label="summary"
    >
      <span
        v-for="seg in segments"
        :key="seg.key"
        class="h-full"
        :class="seg.bar"
        :style="{ width: `${(seg.count / total) * 100}%` }"
      />
    </div>
    <ul v-if="counted" class="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] leading-snug text-ink-muted">
      <li v-for="seg in segments" :key="seg.key" class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-full" :class="seg.bar" aria-hidden="true" />
        {{ seg.label }} <b class="tnum text-ink font-semibold">{{ seg.count }}</b>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

export interface AttendanceCounts { present: number; late: number; absent: number; excused: number }

/** total: the whole bar (e.g. students in a class); the part not counted yet stays grey. */
const props = defineProps<{ counts: AttendanceCounts; total?: number }>();
const { t } = useI18n();

const STYLE = [
  { key: 'present', bar: 'bg-mark-success' },
  { key: 'late', bar: 'bg-mark-warning' },
  { key: 'absent', bar: 'bg-mark-danger' },
  { key: 'excused', bar: 'bg-mark-info' },
] as const;

const counted = computed(() => STYLE.reduce((sum, s) => sum + props.counts[s.key], 0));
const total = computed(() => Math.max(counted.value, props.total ?? 0));
// Statuses with no days are left out of the bar and the legend.
const segments = computed(() => STYLE
  .map((s) => ({ ...s, count: props.counts[s.key], label: t(`teacherPortal.${s.key}`) }))
  .filter((s) => s.count > 0));
const summary = computed(() => segments.value.map((s) => `${s.label} ${s.count}`).join(', '));
</script>
