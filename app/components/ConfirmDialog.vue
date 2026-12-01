<template>
  <AppModal :open="open" :title="title" size="sm" @update:open="emit('update:open', $event)">
    <p class="text-sm text-ink-muted">{{ message }}</p>
    <p v-if="error" role="alert" class="mt-3 rounded border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">{{ error }}</p>
    <template #footer>
      <button type="button" class="btn-secondary" :disabled="busy" @click="emit('update:open', false)"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
      <button type="button" :class="tone === 'danger' ? 'btn-danger' : 'btn-primary'" :disabled="busy" @click="emit('confirm')">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ busy ? $t('common.saving') : (confirmLabel || $t('common.confirm')) }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import AppModal from './AppModal.vue';

// Replaces window.confirm(): translated, styled, and able to show the server's error.
withDefaults(defineProps<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  error?: string;
}>(), { confirmLabel: '', tone: 'primary', busy: false, error: '' });
const emit = defineEmits<{ (e: 'update:open', value: boolean): void; (e: 'confirm'): void }>();
</script>
