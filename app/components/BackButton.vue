<template>
  <!-- The one back control used everywhere: a link when `to` is given, otherwise a button
       that runs the parent's @click, or goes back in history when there is none. -->
  <NuxtLink v-if="to" :to="to" :class="classes" :aria-label="aria" :title="aria">
    <svg xmlns="http://www.w3.org/2000/svg" :class="iconClass" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
    <span v-if="withText">{{ $t('common.back') }}</span>
  </NuxtLink>
  <button v-else type="button" :class="classes" :aria-label="aria" :title="aria" @click="onClick">
    <svg xmlns="http://www.w3.org/2000/svg" :class="iconClass" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
    <span v-if="withText">{{ $t('common.back') }}</span>
  </button>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { RouteLocationRaw } from 'vue-router';

const props = withDefaults(defineProps<{
  /** Where to go; leave out to use @click or the browser history. */
  to?: RouteLocationRaw;
  /** Accessible name; defaults to "Back". */
  label?: string;
  /** Show the word "Back" next to the arrow. */
  withText?: boolean;
  /** boxed: a bordered square (page headers). plain: a round ghost button (app-style top bars). */
  variant?: 'boxed' | 'plain';
  /** Where to go when there is no page to go back to (opened from a link or a notification). */
  fallback?: RouteLocationRaw;
}>(), { to: undefined, label: undefined, withText: false, variant: 'boxed', fallback: undefined });

const { t } = useI18n();
const router = useRouter();
const attrs = useAttrs();

const aria = computed(() => props.label || t('common.back'));
const classes = computed(() => {
  if (props.variant === 'plain') {
    return 'h-10 w-10 shrink-0 rounded-full inline-flex items-center justify-center text-ink hover:bg-surface-2 active:bg-surface-2 transition-colors';
  }
  return props.withText ? 'btn-secondary shrink-0' : 'btn-secondary shrink-0 !px-0 w-9 h-9';
});
const iconClass = computed(() => (props.variant === 'plain' ? 'h-5 w-5' : 'h-4 w-4'));

// A parent @click already runs through the inherited attrs; with none, go back,
// or to the fallback page when this page was the first one opened.
function onClick() {
  if (attrs.onClick) return;
  if (props.fallback && !window.history.state?.back) router.push(props.fallback);
  else router.back();
}
</script>
