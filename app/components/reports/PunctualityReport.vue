<template>
  <div class="flex flex-col gap-5">
    <!-- Filters: month + class, export on the right -->
    <div class="flex flex-wrap items-end justify-between gap-3 print:hidden">
      <div class="flex flex-wrap items-end gap-3">
        <div class="flex flex-col gap-1">
          <label for="punct-month" class="text-xs font-semibold text-ink-muted">{{ $t('punctuality_report.month') }}</label>
          <input id="punct-month" v-model="month" type="month" class="input-field w-44 tnum" :max="currentMonth" @change="load">
        </div>
        <div class="flex flex-col gap-1">
          <label for="punct-class" class="text-xs font-semibold text-ink-muted">{{ $t('punctuality_report.class') }}</label>
          <AppSelect id="punct-class" v-model="classId" class="input-field w-48" @change="load">
            <option :value="null">{{ $t('punctuality_report.all_classes') }}</option>
            <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
          </AppSelect>
        </div>
      </div>
      <ExportButton
        path="/reports/punctuality/export"
        permission="reports.export"
        :filters="{ month, classId: classId ?? undefined }"
        :file-base="`punctuality-${month}`"
        :disabled="!report || !report.rows.length"
      />
    </div>

    <p v-if="report" class="text-xs text-ink-muted">
      {{ $t('punctuality_report.basis', { start: report.schoolStart, end: report.schoolEnd }) }}
      <template v-if="report.lunchBreak">{{ $t('punctuality_report.basis_lunch', { start: report.lunchStart, end: report.lunchEnd }) }}</template>
      {{ $t('punctuality_report.basis_exceptions') }}
    </p>

    <div v-if="error" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm flex items-center justify-between gap-4">
      <span>{{ error }}</span>
      <button type="button" class="btn-secondary" @click="load">{{ $t('common.refresh') }}</button>
    </div>

    <!-- Month totals -->
    <div v-if="report" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard :title="$t('punctuality_report.students')" :value="f.number(report.rows.length)" color-class="bg-primary" />
      <StatCard :title="$t('punctuality_report.late_times')" :value="f.number(report.totals.lateDays)" :hint="f.minutes(report.totals.lateMinutes)" color-class="bg-warning" />
      <StatCard :title="$t('punctuality_report.early_times')" :value="f.number(report.totals.earlyDays)" :hint="f.minutes(report.totals.earlyMinutes)" color-class="bg-warning" />
      <StatCard :title="$t('punctuality_report.avg_late')" :value="report.totals.lateDays ? f.minutes(Math.round(report.totals.lateMinutes / report.totals.lateDays)) : '—'" color-class="bg-danger" />
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('punctuality_report.col_code') }}</th>
              <th>{{ $t('punctuality_report.col_student') }}</th>
              <th>{{ $t('punctuality_report.col_class') }}</th>
              <th class="text-right">{{ $t('punctuality_report.col_late_days') }}</th>
              <th class="text-right">{{ $t('punctuality_report.col_late_minutes') }}</th>
              <th class="text-right">{{ $t('punctuality_report.col_early_days') }}</th>
              <th class="text-right">{{ $t('punctuality_report.col_early_minutes') }}</th>
              <th class="text-right">{{ $t('punctuality_report.col_dismissed') }}</th>
              <th class="text-right">{{ $t('punctuality_report.col_excused') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in pagedRows" :key="r.studentId">
              <td class="text-center text-ink-subtle tnum">{{ (page - 1) * PAGE_SIZE + i + 1 }}</td>
              <td class="font-mono text-xs text-ink-subtle whitespace-nowrap">{{ r.studentCode }}</td>
              <td class="font-semibold text-ink whitespace-nowrap">{{ pick(r.fullNameLo, r.fullNameEn) }}</td>
              <td class="whitespace-nowrap">{{ pick(r.classNameLo, r.classNameEn) || '—' }}</td>
              <td class="text-right tnum">
                <span v-if="r.lateDays" class="badge-warning">{{ f.number(r.lateDays) }}</span>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="text-right tnum whitespace-nowrap">{{ r.lateMinutes ? f.minutes(r.lateMinutes) : '—' }}</td>
              <td class="text-right tnum">
                <span v-if="r.earlyDays" class="badge-warning">{{ f.number(r.earlyDays) }}</span>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="text-right tnum whitespace-nowrap">{{ r.earlyMinutes ? f.minutes(r.earlyMinutes) : '—' }}</td>
              <td class="text-right tnum">
                <span v-if="r.dismissedDays" class="badge-success">{{ f.number(r.dismissedDays) }}</span>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="text-right tnum">
                <span v-if="r.excusedDays" class="badge-info">{{ f.number(r.excusedDays) }}</span>
                <span v-else class="text-ink-subtle">—</span>
              </td>
            </tr>
            <EmptyRow
              v-if="report && !report.rows.length"
              :colspan="10"
              icon="inbox"
              :title="$t('punctuality_report.empty')"
            />
          </tbody>
        </table>
      </div>
      <LoadingSpinner v-if="loading && !report" />
      <PaginationBar
        :loading="loading"
        :current-page="page"
        :total-pages="totalPages"
        :total="report?.rows.length ?? 0"
        :page-size="PAGE_SIZE"
        @update:page="page = $event"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import LoadingSpinner from '../LoadingSpinner.vue';
import { useFormat } from '../../composables/useFormat';
import { getErrorMessage } from '../../utils/errors';
import { useApiClient } from '../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../infrastructure/api/types';

/**
 * Month report of gate punctuality: who arrived after the school start or left
 * before the school end, how many days and how many minutes in total.
 * Data: GET /reports/punctuality (daily_attendance minutes recorded at each scan).
 */
interface Row {
  studentId: number;
  studentCode: string;
  fullNameEn: string;
  fullNameLo: string;
  classNameEn: string | null;
  classNameLo: string | null;
  lateDays: number;
  lateMinutes: number;
  earlyDays: number;
  earlyMinutes: number;
  dismissedDays: number;
  excusedDays: number;
}
interface Report {
  month: string;
  rows: Row[];
  totals: { lateDays: number; lateMinutes: number; earlyDays: number; earlyMinutes: number; dismissedDays: number; excusedDays: number };
  schoolStart: string;
  schoolEnd: string;
  lunchBreak: boolean;
  lunchStart: string;
  lunchEnd: string;
}
interface ClassOption { classId: number; classNameEn: string; classNameLo: string; academicYear: string }

const PAGE_SIZE = 20;

const { locale } = useI18n();
const f = useFormat();
const api = useApiClient();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) ?? '';

const currentMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' }).slice(0, 7);
const month = ref(currentMonth);
const classId = ref<number | null>(null);
const classes = ref<ClassOption[]>([]);
const report = ref<Report | null>(null);
const loading = ref(false);
const error = ref('');
const page = ref(1);

const totalPages = computed(() => Math.max(1, Math.ceil((report.value?.rows.length ?? 0) / PAGE_SIZE)));
const pagedRows = computed(() => (report.value?.rows ?? []).slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));

async function load() {
  if (!month.value) return;
  loading.value = true;
  error.value = '';
  try {
    const params = new URLSearchParams({ month: month.value });
    if (classId.value) params.set('classId', String(classId.value));
    const res = await api<ApiResponse<Report>>(`/reports/punctuality?${params}`);
    report.value = res.data;
    page.value = 1;
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const res = await api<ApiResponse<ClassOption[]>>('/classes/all');
    // This school year's classes only (the newest academic year in the list).
    const latest = res.data.reduce((y, c) => (c.academicYear > y ? c.academicYear : y), '');
    classes.value = res.data.filter((c) => c.academicYear === latest);
  } catch {
    classes.value = [];
  }
  await load();
});
</script>
