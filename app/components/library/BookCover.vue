<template>
  <!-- A book's cover thumbnail (3:4), or a book icon when it has none. -->
  <img
    v-if="url"
    :src="mediaUrl(url) ?? ''"
    alt=""
    loading="lazy"
    class="max-w-none shrink-0 rounded object-cover border border-line bg-surface-2"
    :class="sizeClass"
  >
  <span
    v-else
    class="shrink-0 rounded border border-line bg-surface-2 flex items-center justify-center text-ink-subtle"
    :class="sizeClass"
    aria-hidden="true"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
      <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  </span>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ url?: string | null; size?: 'xs' | 'sm' }>(), { url: null, size: 'sm' });
const mediaUrl = useMediaUrl();
const sizeClass = computed(() => (props.size === 'xs' ? 'w-7 h-9' : 'w-8 h-11'));
</script>
