<script setup lang="ts">
/**
 * The × at the right edge of a text box that empties it. Place it inside a `relative`
 * wrapper next to the input, and give the input right padding (pr-9):
 *
 *   <div class="relative">
 *     <input v-model="q" class="input-field pr-9">
 *     <InputClearButton v-if="q" @clear="q = ''" />
 *   </div>
 *
 * mousedown is prevented so the input keeps focus (a picker's list stays open).
 */
const emit = defineEmits<{ clear: [] }>();
</script>

<template>
  <button
    type="button"
    class="absolute right-2.5 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink"
    :aria-label="$t('common.clear')"
    :title="$t('common.clear')"
    @mousedown.prevent
    @click.stop="emit('clear')"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
    </svg>
  </button>
</template>
