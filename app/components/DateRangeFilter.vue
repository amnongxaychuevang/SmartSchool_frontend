<script setup lang="ts">
/**
 * From–to date filter for lists and reports.
 *
 *   <DateRangeFilter v-model:from="dateFrom" v-model:to="dateTo" @change="load" />
 *
 * The "to" picker cannot go before "from" (and the other way round), and if one is
 * moved past the other the other follows, so the range sent to the API is never
 * backwards. Dates are "YYYY-MM-DD" strings, empty for "no limit".
 */
const from = defineModel<string>('from', { default: '' });
const to = defineModel<string>('to', { default: '' });
const emit = defineEmits<{ change: [] }>();
defineProps<{ max?: string }>();

function setFrom(value: string) {
  from.value = value;
  if (value && to.value && to.value < value) to.value = value;
  emit('change');
}
function setTo(value: string) {
  to.value = value;
  if (value && from.value && from.value > value) from.value = value;
  emit('change');
}
</script>

<template>
  <div class="flex items-center gap-1.5">
    <DateInput
      class="w-auto"
      :model-value="from"
      :max="to || max"
      :placeholder="$t('common.date_from')"
      :aria-label="$t('common.date_from')"
      clearable
      @update:model-value="setFrom"
    />
    <span class="text-ink-subtle" aria-hidden="true">–</span>
    <DateInput
      class="w-auto"
      :model-value="to"
      :min="from || undefined"
      :max="max"
      :placeholder="$t('common.date_to')"
      :aria-label="$t('common.date_to')"
      clearable
      @update:model-value="setTo"
    />
  </div>
</template>
