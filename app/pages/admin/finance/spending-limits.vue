<template>
  <div class="flex flex-col gap-6">
    <!-- Header + Search -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
      <SearchInput v-model="searchInput" class="w-full sm:w-80" :placeholder="$t('limits_admin.search')" @input="handleSearch" @clear="clearSearch" />
      <div class="flex flex-1 flex-wrap items-center gap-3" />
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="adminStore.studentsLoading" />
      <EmptyState v-else-if="!adminStore.students.length" :title="$t('limits_admin.empty')" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('limits_admin.col_code') }}</th>
              <th>{{ $t('limits_admin.col_student') }}</th>
              <th>{{ $t('limits_admin.col_class') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, i) in adminStore.students" :key="s.studentId">
              <td class="text-center tnum text-ink-subtle">{{ (adminStore.studentsPage - 1) * STUDENTS_PER_PAGE + i + 1 }}</td>
              <td class="tnum whitespace-nowrap text-ink-muted">{{ s.studentCode || '—' }}</td>
              <td class="font-semibold">{{ studentName(s) }}</td>
              <td class="text-ink-muted">{{ className(s) }}</td>
              <td class="text-right">
                <button
                  type="button"
                  class="inline-flex items-center justify-center w-8 h-8 rounded border border-line bg-surface text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors"
                  :title="$t('limits_admin.manage')"
                  :aria-label="$t('limits_admin.manage')"
                  @click="openLimits(s)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :loading="adminStore.studentsLoading"
        :current-page="adminStore.studentsPage"
        :total-pages="totalPages"
        :total="adminStore.studentsTotal"
        :page-size="STUDENTS_PER_PAGE"
        @update:page="changePage"
      />
    </section>

    <AppModal
      :open="modal.open"
      :title="modal.student ? $t('limits_admin.modal_title', { name: studentName(modal.student) }) : ''"
      :subtitle="$t('limits_admin.empty_means')"
      size="lg"
      @update:open="modal.open = $event"
    >
      <LoadingSpinner v-if="modal.loading" padding="py-8" />
      <form v-else id="limits-form" class="grid grid-cols-1 sm:grid-cols-2 gap-4" @submit.prevent="handleSubmit">
        <div v-for="field in moneyFields" :key="field.key">
          <label :for="`l-${field.key}`" class="block mb-1.5 text-sm font-semibold">{{ $t(field.label) }}</label>
          <div class="relative">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-subtle">₭</span>
            <input :id="`l-${field.key}`" v-model.number="modal.form[field.key]" type="number" min="0" step="1000" class="input-field pl-7 tnum">
          </div>
        </div>

        <fieldset class="sm:col-span-2">
          <legend class="text-sm font-semibold">{{ $t('limits_admin.blocked') }}</legend>
          <p class="text-xs text-ink-subtle mb-2">{{ $t('limits_admin.blocked_hint') }}</p>
          <EmptyState v-if="!shops.length" :title="$t('limits_admin.no_shops')" size="sm" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label v-for="shop in shops" :key="shop.shopId" class="flex items-center gap-2 rounded border border-line px-3 py-2 text-sm">
              <input v-model="modal.form.blockedShops" type="checkbox" :value="shop.shopId" class="h-4 w-4 rounded border-line-strong">
              {{ locale === 'lo' ? shop.shopNameLo : shop.shopNameEn }}
            </label>
          </div>
        </fieldset>

        <FormField class="sm:col-span-2" :label="$t('limits_admin.notes')" for="l-notes">
          <input id="l-notes" v-model.trim="modal.form.notes" maxlength="255" class="input-field" :placeholder="$t('limits_admin.notes_placeholder')">
        </FormField>
        <p v-if="modal.error" role="alert" class="sm:col-span-2 rounded border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">{{ modal.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="modal.saving" @click="modal.open = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="limits-form" class="btn-primary" :disabled="modal.saving || modal.loading"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ modal.saving ? $t('common.saving') : $t('common.save') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import type { Student } from '../../../domain/models/Student';
import type { Shop } from '../../../domain/models/Finance';
import { ref, reactive, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAdminStore, STUDENTS_PER_PAGE } from '../../../application/stores/admin';
import { financeRepository } from '../../../infrastructure/api/FinanceRepository';
import AppModal from '../../../components/AppModal.vue';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';

definePageMeta({ layout: 'admin' });

const { t, locale } = useI18n();
const toast = useToast();
useHead({ title: () => t('limits_admin.title') });

const adminStore = useAdminStore();
const searchInput = ref('');
const totalPages = computed(() => Math.ceil(adminStore.studentsTotal / STUDENTS_PER_PAGE));
let searchTimeout: ReturnType<typeof setTimeout>;

const studentName = (s: Student) => (locale.value === 'lo' ? s.fullNameLo : s.fullNameEn) || s.fullNameEn;
const className = (s: Student) => {
  const c = s.classStudents?.[0]?.class;
  return c ? (locale.value === 'lo' ? c.classNameLo : c.classNameEn) : '—';
};

const shops = ref<Shop[]>([]);
onMounted(async () => {
  adminStore.fetchStudents({ page: 1 });
  shops.value = (await financeRepository.getShops({ limit: 200 })).shops;
});
const handleSearch = () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => adminStore.fetchStudents({ search: searchInput.value, page: 1 }), 400);
};
const clearSearch = () => { searchInput.value = ''; adminStore.fetchStudents({ search: '', page: 1 }); };
const changePage = (page: number) => adminStore.fetchStudents({ search: searchInput.value, page });

type MoneyKey = 'dailyMax' | 'weeklyMax' | 'perTransactionMax' | 'alertThreshold';
const moneyFields: { key: MoneyKey; label: string }[] = [
  { key: 'dailyMax', label: 'limits_admin.daily' },
  { key: 'weeklyMax', label: 'limits_admin.weekly' },
  { key: 'perTransactionMax', label: 'limits_admin.per_tx' },
  { key: 'alertThreshold', label: 'limits_admin.alert' },
];
const emptyForm = () => ({
  dailyMax: '' as number | '', weeklyMax: '' as number | '', perTransactionMax: '' as number | '', alertThreshold: '' as number | '',
  blockedShops: [] as number[], notes: '',
});
const modal = reactive({ open: false, loading: false, saving: false, error: '', student: null as Student | null, form: emptyForm() });

async function openLimits(student: Student) {
  Object.assign(modal, { open: true, loading: true, saving: false, error: '', student, form: emptyForm() });
  try {
    const { spendingLimit: l } = await financeRepository.getSpendingLimit(student.studentId);
    if (l) {
      const money = (v: unknown) => (v === null || v === undefined ? '' : Number(v));
      modal.form = {
        dailyMax: money(l.dailyMax), weeklyMax: money(l.weeklyMax), perTransactionMax: money(l.perTransactionMax),
        alertThreshold: money(l.alertThreshold), blockedShops: [...(l.blockedShops ?? [])], notes: l.notes ?? '',
      };
    }
  } catch (err) {
    modal.error = getErrorMessage(err, t('common.error'));
  } finally {
    modal.loading = false;
  }
}

async function handleSubmit() {
  if (!modal.student) return;
  modal.saving = true;
  modal.error = '';
  // An empty field is sent as null, which the API stores as "no limit".
  const money = (v: number | '') => (v === '' ? null : v);
  const f = modal.form;
  try {
    await financeRepository.updateSpendingLimit(modal.student.studentId, {
      dailyMax: money(f.dailyMax), weeklyMax: money(f.weeklyMax),
      perTransactionMax: money(f.perTransactionMax), alertThreshold: money(f.alertThreshold),
      blockedShops: f.blockedShops, notes: f.notes,
    });
    modal.open = false;
    toast.success(t('toast.updated', { name: t('entity.spending_limit') }));
  } catch (err) {
    modal.error = getErrorMessage(err, t('common.error'));
  } finally {
    modal.saving = false;
  }
}
</script>
