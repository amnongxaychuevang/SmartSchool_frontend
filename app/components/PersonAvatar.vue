<template>
  <span
    :class="['relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-full bg-primary-soft text-primary-ink font-bold select-none', SIZES[size]]"
  >
    <img
      v-if="src && !failed"
      :src="src"
      :alt="name"
      loading="lazy"
      decoding="async"
      class="w-full h-full object-cover"
      @error="failed = true"
    >
    <svg
      v-else
      xmlns="http://www.w3.org/2000/svg"
      :class="ICON_SIZES[size]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      stroke-width="1.8"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const props = withDefaults(defineProps<{
  name: string;
  /** Server path like /uploads/students/x.webp, an absolute URL, or a blob: preview. */
  photoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}>(), { photoUrl: null, size: 'sm' });

const SIZES = {
  xs: 'w-6 h-6 text-[11px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-24 h-24 text-3xl',
};

const ICON_SIZES = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

const mediaUrl = useMediaUrl();
const src = computed(() => mediaUrl(props.photoUrl));

const failed = ref(false);
watch(src, () => (failed.value = false));
</script>
