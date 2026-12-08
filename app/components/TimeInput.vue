<script setup lang="ts">
/**
 * Time box shown the school's way; v-model is "HH:mm" text (empty = none).
 * Attributes (id, required, min, max, disabled, aria-label, @change, class...) work as on
 * <input type="time">. Add `clearable` on optional fields for an (x) that empties it.
 */
import PickerField from './PickerField.vue';

defineProps<{ modelValue: string | null | undefined; placeholder?: string; clearable?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
</script>

<template>
  <PickerField type="time" :model-value="modelValue" :placeholder="placeholder" :clearable="clearable" @update:model-value="emit('update:modelValue', $event)" />
</template>
