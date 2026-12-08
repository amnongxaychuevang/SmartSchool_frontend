<script setup lang="ts">
/**
 * A dashed box for picking one image (a slip, a medical certificate...): tap to choose,
 * shows a thumbnail and the file name once picked. The file is uploaded by the page.
 *
 *   <ImagePickBox id="leave-doc" v-model="docFile" :label="$t('...')" />
 */
const props = withDefaults(defineProps<{
  modelValue: File | null;
  id: string;
  label: string;
  required?: boolean;
}>(), { required: false });
const emit = defineEmits<{ 'update:modelValue': [file: File | null] }>();

const ACCEPT = 'image/jpeg,image/png,image/webp';
const preview = ref('');
watch(() => props.modelValue, (file) => {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = file ? URL.createObjectURL(file) : '';
}, { immediate: true });
onBeforeUnmount(() => { if (preview.value) URL.revokeObjectURL(preview.value); });

const onChange = (e: Event) => {
  const input = e.target as HTMLInputElement;
  emit('update:modelValue', input.files?.[0] ?? null);
  input.value = '';
};
</script>

<template>
  <div class="flex items-center gap-2">
    <label
      :for="id"
      class="flex flex-1 min-w-0 items-center gap-3 rounded-xl border border-dashed px-3 py-2.5 cursor-pointer transition-colors focus-within:border-primary"
      :class="modelValue ? 'border-success-line bg-success-soft/40' : 'border-line-strong hover:border-primary hover:bg-primary-soft/40'"
    >
      <img v-if="preview" :src="preview" alt="" class="h-12 w-12 rounded-lg border border-line object-cover shrink-0">
      <span v-else class="h-12 w-12 rounded-lg bg-surface-2 grid place-items-center text-ink-subtle shrink-0">
        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-sm font-semibold text-ink truncate">{{ modelValue ? modelValue.name : label }}</span>
        <span class="block text-xs text-ink-subtle">{{ modelValue ? $t('upload.change') : 'JPG · PNG · WEBP · 5 MB' }}</span>
      </span>
      <input :id="id" type="file" :required="required && !modelValue" :accept="ACCEPT" class="sr-only" @change="onChange">
    </label>
    <button
      v-if="modelValue && !required"
      type="button"
      class="h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-ink-subtle hover:bg-surface-2 hover:text-danger"
      :aria-label="$t('upload.remove')"
      @click="emit('update:modelValue', null)"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
    </button>
  </div>
</template>
