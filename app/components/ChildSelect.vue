<script setup lang="ts">
/**
 * Parent pages: which child the page shows, as a select in the filter row (after the
 * SearchInput). Hidden when the parent has only one child.
 *
 *   <ChildSelect v-model="childId" @change="loadChild" />
 */
import { useParentStore } from '../application/stores/parent';

defineProps<{ modelValue: number | null }>();
const emit = defineEmits<{ 'update:modelValue': [value: number]; change: [value: number] }>();

const parentStore = useParentStore();
const { locale } = useI18n();
const name = (c: { fullNameLo?: string | null; fullNameEn?: string | null }) =>
  (locale.value === 'lo' ? c.fullNameLo || c.fullNameEn : c.fullNameEn || c.fullNameLo) || '';

function onChange(value: number) {
  emit('update:modelValue', value);
  emit('change', value);
}
</script>

<template>
  <AppSelect
    v-if="parentStore.children.length > 1"
    :model-value="modelValue"
    class="input-field w-full sm:w-56"
    :aria-label="$t('parentPortal.select_child')"
    @update:model-value="onChange(Number($event))"
  >
    <option v-for="child in parentStore.children" :key="child.studentId" :value="child.studentId">{{ name(child) }}</option>
  </AppSelect>
</template>
