<template>
  <!-- The EduSmart mark for small places (sidebar, tab icon): a cap on blue with a gold tassel.
       The full illustrated logo (AppLogo) stays for large places such as sign-in and print. -->
  <span
    class="inline-grid place-items-center shrink-0 rounded-[10px] bg-gradient-to-br from-primary to-primary-hover text-white shadow-sm"
    :class="size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'"
    role="img"
    aria-label="EduSmart"
  >
    <svg :class="size === 'sm' ? 'w-5 h-5' : 'w-[22px] h-[22px]'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M22 9 12 4 2 9l10 5 10-5Z" />
      <path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
      <path d="M22 9v5" class="stroke-brand-gold" />
      <circle cx="22" cy="15.5" r="1.3" class="fill-brand-gold" stroke="none" />
    </svg>
  </span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: 'sm' | 'md' }>(), { size: 'md' });
</script>
