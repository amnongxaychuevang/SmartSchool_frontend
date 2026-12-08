<template>
  <!-- Tab pages on phones: who is signed in, in place of the page title. Opens the account sheet. -->
  <button
    type="button"
    class="flex min-w-0 items-center gap-2.5 -ml-1 rounded-full py-1 pl-1 pr-2 text-left hover:bg-surface-2 active:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    :aria-label="$t('greeting.open_account')"
  >
    <!-- The user's photo, else the person icon: the same avatar as in the "More" sheet -->
    <PersonAvatar :name="name" :photo-url="authStore.user?.avatarUrl" size="md" />
    <span class="min-w-0 leading-tight">
      <span class="block text-xs text-ink-muted">{{ $t(`greeting.${part}`) }}</span>
      <span class="block truncate text-[15px] font-bold text-ink">{{ name }}</span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../application/stores/auth';
import PersonAvatar from '../PersonAvatar.vue';

const { locale } = useI18n();
const authStore = useAuthStore();
const name = computed(() => {
  const u = authStore.user;
  return (locale.value === 'lo' ? u?.fullNameLo || u?.fullNameEn : u?.fullNameEn || u?.fullNameLo) || '';
});

// Set on the device after the page loads, so the server render and the page agree.
const part = ref<'morning' | 'afternoon' | 'evening'>('morning');
onMounted(() => { part.value = dayPart(schoolHour()); });
</script>
