<template>
  <!-- A register's state on a lesson card: checked, being taught now, missed, or later today -->
  <span class="shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap" :class="CLS[state]">
    <span v-if="state === 'now'" class="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true" />
    {{ state === 'now' && nowLabel ? nowLabel : $t(`period_att.state_${state}`) }}
  </span>
</template>

<script lang="ts">
export type RegisterCardState = 'checked' | 'now' | 'missing' | 'later';
</script>

<script setup lang="ts">
defineProps<{ state: RegisterCardState; nowLabel?: string }>();

const CLS: Record<RegisterCardState, string> = {
  checked: 'bg-success-soft text-success',
  now: 'bg-primary-soft text-primary-ink',
  missing: 'bg-warning-soft text-warning',
  later: 'bg-surface-2 text-ink-subtle',
};
</script>
