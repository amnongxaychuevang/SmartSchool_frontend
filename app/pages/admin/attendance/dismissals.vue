<template>
  <div class="flex flex-col gap-5">
    <!-- Filters + add -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="flex flex-wrap items-end gap-3">
        <div class="flex flex-col gap-1">
          <label for="dis-month" class="text-xs font-semibold text-ink-muted">{{ $t('dismissals.month') }}</label>
          <input id="dis-month" v-model="month" type="month" class="input-field w-44 tnum" @change="load">
        </div>
        <div class="flex flex-col gap-1">
          <label for="dis-class" class="text-xs font-semibold text-ink-muted">{{ $t('dismissals.class') }}</label>
          <AppSelect id="dis-class" v-model="classFilter" class="input-field w-48" @change="load">
            <option :value="null">{{ $t('dismissals.all_classes') }}</option>
            <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
          </AppSelect>
        </div>
      </div>
      <button type="button" class="btn-primary" @click="openNew">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('dismissals.add') }}
      </button>
    </div>

    <p class="text-sm text-ink-muted">{{ $t('dismissals.help') }}</p>

    <div v-if="error" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm flex items-center justify-between gap-4">
      <span>{{ error }}</span>
      <button type="button" class="btn-secondary" @click="load">{{ $t('common.refresh') }}</button>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('dismissals.col_date') }}</th>
              <th>{{ $t('dismissals.col_class') }}</th>
              <th>{{ $t('dismissals.col_time') }}</th>
              <th>{{ $t('dismissals.col_reason') }}</th>
              <th>{{ $t('dismissals.col_by') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(d, i) in dismissals" :key="d.id">
              <td class="text-center text-ink-subtle tnum">{{ i + 1 }}</td>
              <td class="whitespace-nowrap tnum">{{ f.date(d.date) }}</td>
              <td class="font-semibold text-ink whitespace-nowrap">{{ pick(d.class.classNameLo, d.class.classNameEn) }}</td>
              <td class="tnum whitespace-nowrap">{{ d.dismissedAt }}</td>
              <td class="max-w-sm truncate" :title="d.reason">{{ d.reason }}</td>
              <td class="text-ink-muted whitespace-nowrap">{{ d.creator ? pick(d.creator.fullNameLo, d.creator.fullNameEn) : '—' }}</td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openEdit(d)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="askDelete(d)" />
                </div>
              </td>
            </tr>
            <EmptyRow v-if="!loading && !dismissals.length" :colspan="7" icon="inbox" :title="$t('dismissals.empty')" />
          </tbody>
        </table>
      </div>
      <LoadingSpinner v-if="loading && !dismissals.length" />
    </section>

    <AppModal :open="modal.open" :title="$t('dismissals.add')" @update:open="modal.open = $event">
      <form id="dismissal-form" class="flex flex-col gap-4" @submit.prevent="save">
        <FormField v-slot="{ id }" :label="$t('dismissals.class')" required>
          <AppSelect :id="id" v-model="modal.classId" required>
            <option :value="null" disabled>{{ $t('dismissals.choose_class') }}</option>
            <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
          </AppSelect>
        </FormField>
        <div class="grid grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('dismissals.col_date')" required>
            <input :id="id" v-model="modal.date" type="date" required class="input-field tnum">
          </FormField>
          <FormField v-slot="{ id }" :label="$t('dismissals.col_time')" required>
            <input :id="id" v-model="modal.dismissedAt" type="time" required class="input-field tnum">
          </FormField>
        </div>
        <FormField v-slot="{ id }" :label="$t('dismissals.col_reason')" required>
          <input :id="id" v-model.trim="modal.reason" type="text" required maxlength="255" class="input-field" :placeholder="$t('dismissals.reason_placeholder')">
        </FormField>
        <p class="text-xs text-ink-subtle">{{ $t('dismissals.one_per_day') }}</p>
        <p v-if="modal.error" role="alert" class="text-sm text-danger">{{ modal.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="modal.saving" @click="modal.open = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="dismissal-form" class="btn-primary" :disabled="modal.saving || !modal.classId">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ modal.saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import { useFormat } from '../../../composables/useFormat';
import { getErrorMessage } from '../../../utils/errors';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../../infrastructure/api/types';

/**
 * Classes let go before the end of the school day (teacher absent, event, ...).
 * Students of that class who leave after the time are not counted as leaving early,
 * including in the punctuality report for days already past.
 */
definePageMeta({ layout: 'admin' });

interface Dismissal {
  id: number;
  classId: number;
  date: string;
  dismissedAt: string;
  reason: string;
  class: { classNameEn: string; classNameLo: string };
  creator: { fullNameEn: string; fullNameLo: string } | null;
}
interface ClassOption { classId: number; classNameEn: string; classNameLo: string; academicYear: string }

const { t, locale } = useI18n();
const f = useFormat();
const api = useApiClient();
const dialog = useDialog();
const toast = useToast();
useHead({ title: () => t('nav.classDismissals') });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) ?? '';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' });

const month = ref(today().slice(0, 7));
const classFilter = ref<number | null>(null);
const classes = ref<ClassOption[]>([]);
const dismissals = ref<Dismissal[]>([]);
const loading = ref(false);
const error = ref('');

const modal = reactive({
  open: false, saving: false, error: '',
  classId: null as number | null, date: today(), dismissedAt: '14:00', reason: '',
});

function monthRange(m: string) {
  const [y, mo] = m.split('-').map(Number);
  const last = new Date(Date.UTC(y!, mo!, 0)).getUTCDate();
  return { from: `${m}-01`, to: `${m}-${String(last).padStart(2, '0')}` };
}

async function load() {
  if (!month.value) return;
  loading.value = true;
  error.value = '';
  try {
    const params = new URLSearchParams(monthRange(month.value));
    if (classFilter.value) params.set('classId', String(classFilter.value));
    const res = await api<ApiResponse<{ dismissals: Dismissal[] }>>(`/attendance/dismissals?${params}`);
    dismissals.value = res.data.dismissals;
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
}

function openNew() {
  Object.assign(modal, { open: true, saving: false, error: '', classId: classFilter.value, date: today(), dismissedAt: '14:00', reason: '' });
}

function openEdit(d: Dismissal) {
  Object.assign(modal, { open: true, saving: false, error: '', classId: d.classId, date: String(d.date).slice(0, 10), dismissedAt: d.dismissedAt, reason: d.reason });
}

async function save() {
  modal.saving = true;
  modal.error = '';
  try {
    await api('/attendance/dismissals', {
      method: 'POST',
      body: { classId: modal.classId, date: modal.date, dismissedAt: modal.dismissedAt, reason: modal.reason },
    });
    modal.open = false;
    await load();
    toast.success(t('toast.created', { name: t('entity.dismissal') }));
  } catch (err) {
    modal.error = getErrorMessage(err);
  } finally {
    modal.saving = false;
  }
}

function askDelete(d: Dismissal) {
  dialog.confirm({
    title: t('dismissals.delete_title'),
    message: t('dismissals.delete_message', { cls: pick(d.class.classNameLo, d.class.classNameEn), date: f.date(d.date) }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    successMessage: t('toast.deleted', { name: t('entity.dismissal') }),
    onConfirm: async () => {
      await api(`/attendance/dismissals/${d.id}`, { method: 'DELETE' });
      await load();
    },
  });
}

onMounted(async () => {
  try {
    const res = await api<ApiResponse<ClassOption[]>>('/classes/all');
    const latest = res.data.reduce((y, c) => (c.academicYear > y ? c.academicYear : y), '');
    classes.value = res.data.filter((c) => c.academicYear === latest);
  } catch {
    classes.value = [];
  }
  await load();
});
</script>
