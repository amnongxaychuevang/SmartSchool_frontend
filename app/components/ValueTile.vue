<template>
  <!-- The square at the start of a list card: a number with a short caption under it
       (2 / ມື້, 95 / /100, 15 / ກ.ຍ.), or an icon (default slot). Content sits dead centre;
       the caption keeps a normal line height so Lao vowels and tone marks are not clipped. -->
  <span
    class="shrink-0 rounded-2xl ring-1 ring-inset flex flex-col items-center justify-center text-center select-none"
    :class="[TONES[tone], SIZES[size]]"
  >
    <slot>
      <span class="font-bold tnum leading-none tracking-tight" :class="valueClass">{{ value }}</span>
      <span v-if="caption" class="mt-1 text-[11px] leading-[1.35] font-semibold opacity-80 tnum max-w-full px-1 truncate">{{ caption }}</span>
    </slot>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export type ValueTileTone = 'primary' | 'success' | 'danger' | 'warning' | 'neutral';

const props = withDefaults(defineProps<{
  value?: string | number;
  caption?: string;
  tone?: ValueTileTone;
  /** sm: icon in a compact list row; md: list cards; lg: headline figures. */
  size?: 'sm' | 'md' | 'lg';
}>(), { value: '', caption: '', tone: 'primary', size: 'md' });

const SIZES = { sm: 'h-11 w-11 rounded-xl', md: 'h-14 w-14', lg: 'h-16 w-16' };

const TONES: Record<ValueTileTone, string> = {
  primary: 'bg-primary-soft text-primary ring-primary/15',
  success: 'bg-success-soft text-success ring-success/20',
  danger: 'bg-danger-soft text-danger ring-danger/20',
  warning: 'bg-warning-soft text-warning ring-warning/25',
  neutral: 'bg-surface-2 text-ink-muted ring-line',
};

// Long values (99.5, 1,250) step down a size so they never touch the edges.
const valueClass = computed(() => {
  const len = String(props.value).length;
  if (props.size === 'lg') return len > 4 ? 'text-lg' : 'text-2xl';
  return len > 3 ? 'text-base' : 'text-xl';
});
</script>
