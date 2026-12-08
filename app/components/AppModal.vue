<template>
  <ModalShell :open="open" :labelledby="titleId" @close="close">
    <div :class="['relative w-full panel-float flex flex-col max-h-[90vh]', sizes[size]]">
      <header class="flex items-center justify-between gap-3 px-4 sm:px-5 py-2 border-b border-line">
        <div class="min-w-0">
          <h2 :id="titleId" class="text-base font-bold leading-tight">{{ title }}</h2>
          <p v-if="subtitle" class="mt-0.5 text-xs text-ink-muted">{{ subtitle }}</p>
        </div>
        <button
          type="button"
          class="w-7 h-7 -mr-1 rounded flex items-center justify-center text-ink-subtle hover:bg-surface-2 hover:text-ink"
          :aria-label="$t('common.close')"
          @click="close"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </header>
      <div class="px-4 sm:px-5 py-3 sm:py-4 overflow-y-auto">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="flex items-center justify-end gap-2 px-4 sm:px-5 py-2.5 border-t border-line bg-surface-2/50 max-sm:[&>*]:flex-1">
        <slot name="footer" />
      </footer>
    </div>
  </ModalShell>
</template>

<script setup lang="ts">
// Standard dialog layout (title bar, scrolling body, footer). Keyboard and focus
// handling come from ModalShell.
import { useId } from 'vue';
import ModalShell from './ModalShell.vue';

withDefaults(defineProps<{ open: boolean; title: string; subtitle?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }>(), { size: 'md', subtitle: undefined });
const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>();

const titleId = useId();
const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
const close = () => emit('update:open', false);
</script>
