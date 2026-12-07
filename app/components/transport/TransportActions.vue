<template>
  <!-- Live-page actions: open the driver console, or record a card tap by hand. -->
  <div class="flex items-center gap-2 shrink-0">
    <NuxtLink to="/driver/bus" class="btn-secondary">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
      {{ $t('driver_console.launch_btn') }}
    </NuxtLink>
    <button type="button" class="btn-primary" @click="scanOpen = true">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
      {{ $t('transport.tap_card') }}
    </button>
    <BusScanModal v-model:open="scanOpen" @scanned="emit('scanned')" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BusScanModal from './BusScanModal.vue';

const emit = defineEmits<{ scanned: [] }>();
const scanOpen = ref(false);
</script>
