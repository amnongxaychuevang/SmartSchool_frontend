<template>
  <!-- In the app (parent/teacher portals on a phone or tablet) the topbar already shows the page name,
       so the title is kept for screen readers only (.page-title); a header with nothing else left is dropped. -->
  <div
    class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    :class="!subtitle && !$slots.default ? 'page-title' : ''"
  >
    <div class="min-w-0" :class="!subtitle ? 'page-title' : ''">
      <p v-if="eyebrow" class="page-title text-[11px] font-bold uppercase tracking-wide text-primary-ink">{{ eyebrow }}</p>
      <h2 class="page-title text-2xl font-bold tracking-tight text-ink">{{ title }}</h2>
      <p v-if="subtitle" class="mt-1 text-sm text-ink-muted">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.default" class="flex flex-wrap items-center gap-2 sm:ml-auto">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; subtitle?: string; eyebrow?: string }>();
</script>
