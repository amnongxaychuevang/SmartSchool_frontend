<template>
  <!-- Phones: a small card offering to put EduSmart on the home screen. Sits above the bottom
       menu when the page has one (withBottomNav), otherwise at the bottom edge. -->
  <div
    v-if="ready && visible"
    class="lg:hidden fixed inset-x-3 z-40 rounded-xl border border-line bg-surface shadow-lg px-3 py-2.5 flex items-center gap-3"
    :class="withBottomNav ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]' : 'bottom-[calc(0.75rem+env(safe-area-inset-bottom))]'"
  >
    <img src="/icon-192.png" alt="" class="h-9 w-9 rounded-lg shrink-0">
    <div class="flex-1 min-w-0">
      <p class="text-sm font-semibold text-ink">{{ $t('pwa.title') }}</p>
      <p class="text-xs text-ink-muted">{{ canPrompt ? $t('pwa.hint') : $t('pwa.ios_hint') }}</p>
    </div>
    <button v-if="canPrompt" type="button" class="btn-primary h-9 min-h-0 px-3 text-sm shrink-0" @click="install">{{ $t('pwa.install') }}</button>
    <button type="button" class="h-9 w-9 grid place-items-center rounded-lg text-ink-muted hover:bg-surface-2 shrink-0" :aria-label="$t('common.close')" @click="dismiss">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useInstallApp } from '../composables/useInstallApp';

withDefaults(defineProps<{ withBottomNav?: boolean }>(), { withBottomNav: true });

const { visible, canPrompt, install, dismiss } = useInstallApp();
// Rendered after mount only: the server cannot know whether the app is installed.
const ready = ref(false);
onMounted(() => { ready.value = true; });
</script>
