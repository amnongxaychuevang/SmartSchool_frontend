<template>
  <div class="flex flex-col gap-6 w-full">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <PageHeader :title="$t('calendar.title')" :subtitle="$t('calendar.subtitle_admin')" />
      <button v-if="canEdit" type="button" class="btn-secondary" :disabled="importing" @click="askImport">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        {{ importing ? $t('common.saving') : $t('calendar.import_holidays', { year }) }}
      </button>
    </div>
    <SchoolCalendar :key="calendarKey" :editable="canEdit" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import PageHeader from '../../components/PageHeader.vue';
import SchoolCalendar from '../../components/SchoolCalendar.vue';
import { useAuthStore } from '../../application/stores/auth';
import { hasPermission } from '../../components/layout/adminNav';
import { useApiClient } from '../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../infrastructure/api/types';
import { getErrorMessage } from '../../utils/errors';

definePageMeta({ layout: 'admin' });

const { t, locale } = useI18n();
useHead({ title: () => t('calendar.title') });

// Everyone with the page may look; adding and changing events needs academics.manage.
const authStore = useAuthStore();
const canEdit = computed(() => hasPermission(authStore.permissions, 'academics.manage'));

// Lao public holidays for the current year (server list, from the PM's Office notice).
const api = useApiClient();
const dialog = useDialog();
const year = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' }).slice(0, 4);
const importing = ref(false);
const calendarKey = ref(0);

interface ImportResult { added: { titleLo: string; titleEn: string; start: string }[]; skipped: number }

function askImport() {
  dialog.confirm({
    title: t('calendar.import_holidays', { year }),
    message: t('calendar.import_confirm', { year }),
    confirmLabel: t('calendar.import_go'),
    onConfirm: async () => {
      importing.value = true;
      try {
        const res = await api<ApiResponse<ImportResult>>('/calendar/public-holidays', { method: 'POST', body: { year: Number(year) } });
        calendarKey.value += 1;
        const names = res.data.added.map((h) => `• ${h.start} ${locale.value === 'lo' ? h.titleLo : h.titleEn}`).join('\n');
        await dialog.success(
          t('calendar.import_done', { added: res.data.added.length, skipped: res.data.skipped }) + (names ? `\n\n${names}` : '') + `\n\n${t('calendar.import_check')}`,
        );
      } catch (err) {
        await dialog.error(getErrorMessage(err));
      } finally {
        importing.value = false;
      }
    },
  });
}
</script>
