<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <p class="text-sm text-ink-muted max-w-3xl">{{ $t('manual_entry.intro') }}</p>
      <NuxtLink to="/admin/attendance/kiosk" class="btn-secondary text-xs shrink-0">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
        </svg>
        {{ $t('manual_entry.open_kiosk') }}
      </NuxtLink>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Form -->
      <form class="panel p-5 lg:col-span-5 xl:col-span-4 flex flex-col gap-4" @submit.prevent="submit">
        <div>
          <label for="me-student" class="block mb-1.5 text-sm font-semibold">{{ $t('manual_entry.student') }} <span class="text-danger">*</span></label>
          <div v-if="selected" class="flex items-center gap-3 rounded-lg border border-line p-3">
            <PersonAvatar :name="studentName(selected)" :photo-url="selected.photoUrl" size="sm" />
            <div class="min-w-0 flex-1">
              <p class="text-sm font-semibold truncate">{{ studentName(selected) }}</p>
              <p class="text-xs text-ink-muted tnum truncate">
                {{ selected.studentCode }}<template v-if="className(selected)"> · {{ className(selected) }}</template>
              </p>
              <p class="text-[11px] mt-0.5" :class="selected.cards[0] ? 'text-ink-subtle' : 'text-warning'">
                {{ selected.cards[0] ? $t('manual_entry.card_uid', { uid: selected.cards[0].cardUid }) : $t('manual_entry.no_active_card') }}
              </p>
            </div>
            <button type="button" class="btn-secondary text-xs px-2.5 py-1" @click="clearStudent">{{ $t('manual_entry.change') }}</button>
          </div>
          <div v-else class="relative">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="me-student"
              v-model="search"
              type="text"
              autocomplete="off"
              class="input-field pl-9 pr-9"
              :placeholder="$t('manual_entry.search_ph')"
              @focus="pickerOpen = true; findStudents()"
              @input="onSearch"
              @blur="pickerOpen = false"
              @keydown.esc="pickerOpen = false"
            >
            <InputClearButton v-if="search" @clear="search = ''; onSearch()" />
            <ul v-if="pickerOpen" class="absolute z-30 mt-1 w-full panel-float py-1 max-h-72 overflow-y-auto scrollbar-thin">
              <li v-if="searching" class="px-3 py-3 text-xs text-ink-subtle text-center">{{ $t('common.loading') }}</li>
              <template v-else>
                <li
                  v-for="s in results"
                  :key="s.studentId"
                  class="px-3 py-2 cursor-pointer flex items-center gap-2 hover:bg-primary-soft transition-colors"
                  @mousedown.prevent="pick(s)"
                >
                  <PersonAvatar :name="studentName(s)" :photo-url="s.photoUrl" size="xs" />
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-ink truncate">{{ studentName(s) }}</p>
                    <p class="text-[11px] text-ink-subtle tnum truncate">{{ s.studentCode }}<template v-if="className(s)"> · {{ className(s) }}</template></p>
                  </div>
                </li>
                <li v-if="!results.length" class="px-3 py-3 text-xs text-ink-subtle text-center">{{ $t('manual_entry.no_students') }}</li>
              </template>
            </ul>
          </div>
        </div>

        <fieldset>
          <legend class="block mb-1.5 text-sm font-semibold">{{ $t('manual_entry.reason') }} <span class="text-danger">*</span></legend>
          <div class="grid grid-cols-2 gap-2">
            <label
              v-for="r in REASONS"
              :key="r"
              class="flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors"
              :class="reason === r ? 'border-primary bg-primary-soft text-primary-ink font-semibold' : 'border-line hover:bg-surface-2'"
            >
              <input v-model="reason" type="radio" name="me-reason" :value="r" class="sr-only">
              {{ $t(`manual_entry.reason_${r}`) }}
            </label>
          </div>
        </fieldset>

        <FormField :label="$t('manual_entry.note')" :required="reason === 'other'" for="me-note">
          <input id="me-note" v-model.trim="note" type="text" maxlength="200" class="input-field" :required="reason === 'other'" :placeholder="$t('manual_entry.note_ph')">
        </FormField>

        <FormField :label="$t('attendance_simulator.gate_optional')" for="me-gate">
          <input id="me-gate" v-model.trim="gate" type="text" maxlength="50" class="input-field" :placeholder="$t('attendance_simulator.gate_placeholder')">
        </FormField>

        <div class="flex items-center justify-between gap-3 pt-1">
          <p class="text-[11px] text-ink-subtle">{{ $t('attendance_simulator.auto_direction') }}</p>
          <button type="submit" class="btn-primary shrink-0" :disabled="!selected || !reason || saving">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
            {{ saving ? $t('common.saving') : $t('manual_entry.submit') }}
          </button>
        </div>

        <p
          v-if="result"
          role="status"
          class="rounded-lg border px-3 py-2 text-sm"
          :class="result.duplicate ? 'border-warning-line bg-warning-soft text-warning' : 'border-success-line bg-success-soft text-success'"
        >
          {{ resultText }}
        </p>
        <p v-if="error" role="alert" class="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">{{ error }}</p>
      </form>

      <!-- Today's on-behalf entries (from the database) -->
      <section class="panel lg:col-span-7 xl:col-span-8 overflow-hidden flex flex-col">
        <div class="px-4 py-3 border-b border-line flex items-center gap-2">
          <h2 class="font-bold text-sm text-ink">{{ $t('manual_entry.today') }}</h2>
          <span class="text-xs text-ink-subtle tnum">({{ total }})</span>
        </div>
        <LoadingSpinner v-if="loading && !logs.length" />
        <EmptyState v-else-if="!logs.length" :title="$t('manual_entry.today_empty')" size="sm" />
        <div v-else class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('cards_admin.col_student') }}</th>
                <th class="text-center">{{ $t('common.status') }}</th>
                <th>{{ $t('manual_entry.reason') }}</th>
                <th>{{ $t('manual_entry.recorded_by') }}</th>
                <th class="text-right">{{ $t('attendance_simulator.time') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(l, i) in logs" :key="l.logId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
                <td class="whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <PersonAvatar :name="studentName(l.student)" :photo-url="l.student.photoUrl" size="xs" />
                    <div>
                      <p class="text-xs font-semibold leading-tight">{{ studentName(l.student) }}</p>
                      <p class="text-[11px] text-ink-muted tnum leading-tight">{{ l.student.studentCode }}</p>
                    </div>
                  </div>
                </td>
                <td class="text-center whitespace-nowrap">
                  <span :class="l.logType === 'check_in' ? 'badge-success' : 'badge-info'" class="!text-[11px] !py-0.5">
                    {{ l.logType === 'check_in' ? $t('attendance_simulator.check_in') : $t('attendance_simulator.check_out') }}
                  </span>
                </td>
                <td class="text-xs max-w-xs"><p class="line-clamp-1" :title="remarkText(l.remark)">{{ remarkText(l.remark) }}</p></td>
                <td class="text-xs text-ink-muted whitespace-nowrap">{{ l.manualEnterer ? pickName(l.manualEnterer) : '—' }}</td>
                <td class="text-right text-xs tnum whitespace-nowrap">{{ f.time(l.logTime) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <PaginationBar
          v-if="total > pageSize"
          :loading="loading"
          :current-page="page"
          :total-pages="totalPages"
          :total="total"
          :page-size="pageSize"
          @update:page="loadToday"
          @update:page-size="(size) => { pageSize = size; loadToday(1); }"
        />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import type { ApiResponse } from '../../../infrastructure/api/types';
import type { ScanResult } from '../../../domain/models/School';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { getErrorMessage, getScanErrorMessage } from '../../../utils/errors';

const REASONS = ['forgot_card', 'lost_card', 'scanner_down', 'other'] as const;
type Reason = (typeof REASONS)[number];

interface Named { fullNameEn: string; fullNameLo: string }
interface StudentOption extends Named {
  studentId: number; studentCode: string; photoUrl: string | null;
  classStudents: { class: { classNameEn: string; classNameLo: string } }[];
  cards: { cardUid: string }[];
}
interface ManualLog {
  logId: number; logType: 'check_in' | 'check_out'; logTime: string; remark: string | null;
  manualEnterer: Named | null;
  student: Named & { studentId: number; studentCode: string; photoUrl: string | null };
}

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const f = useFormat();
const api = useApiClient();
useHead({ title: () => t('manual_entry.title') });

const pickName = (n: Named) => (locale.value === 'lo' ? n.fullNameLo || n.fullNameEn : n.fullNameEn || n.fullNameLo) || '';
const studentName = (s: Named) => pickName(s);
const className = (s: StudentOption) => {
  const c = s.classStudents[0]?.class;
  return c ? (locale.value === 'lo' ? c.classNameLo || c.classNameEn : c.classNameEn || c.classNameLo) : '';
};
// Stored as "reason" or "reason: note".
const remarkText = (remark: string | null) => {
  if (!remark) return '—';
  const [code, ...rest] = remark.split(': ');
  const label = code && (REASONS as readonly string[]).includes(code) ? t(`manual_entry.reason_${code}`) : code ?? '';
  return rest.length ? `${label}: ${rest.join(': ')}` : label;
};

// ── Student picker (server search; includes students whose card is lost) ──
const search = ref('');
const results = ref<StudentOption[]>([]);
const searching = ref(false);
const pickerOpen = ref(false);
const selected = ref<StudentOption | null>(null);
let searchTimer: ReturnType<typeof setTimeout> | undefined;
let searchSeq = 0;

async function findStudents() {
  const seq = ++searchSeq;
  searching.value = true;
  try {
    const query = new URLSearchParams({ search: search.value.trim() });
    const res = await api<ApiResponse<{ students: StudentOption[] }>>(`/attendance/manual-entry/students?${query}`);
    if (seq === searchSeq) results.value = res.data.students;
  } catch (err) {
    if (seq === searchSeq) error.value = getErrorMessage(err);
  } finally {
    if (seq === searchSeq) searching.value = false;
  }
}
function onSearch() {
  pickerOpen.value = true;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(findStudents, 300);
}
function pick(s: StudentOption) {
  selected.value = s;
  pickerOpen.value = false;
  result.value = null;
  error.value = '';
}
function clearStudent() {
  selected.value = null;
  search.value = '';
}

// ── Submit ──
const reason = ref<Reason | ''>('');
const note = ref('');
const gate = ref('Main Gate');
const saving = ref(false);
const error = ref('');
const result = ref<(ScanResult & { name: string }) | null>(null);
const sound = useKioskSound(ref(true), locale);

const resultText = computed(() => {
  const r = result.value;
  if (!r) return '';
  if (r.duplicate) {
    return `${r.name}: ${t(r.duplicateReason === 'min_stay' ? 'attendance_simulator.min_stay_note' : 'attendance_simulator.already_scanned_note', { time: f.time(r.time) })}`;
  }
  const what = r.logType === 'check_in' ? t('attendance_simulator.check_in') : t('attendance_simulator.check_out');
  const late = r.lateMinutes ? ` · ${t('punctuality.late', { d: f.minutes(r.lateMinutes) })}` : '';
  const early = r.earlyLeaveMinutes ? ` · ${t('punctuality.early', { d: f.minutes(r.earlyLeaveMinutes) })}` : '';
  return `${t('manual_entry.recorded', { name: r.name, what, time: f.time(r.time) })}${late}${early}`;
});

async function submit() {
  if (!selected.value || !reason.value) return;
  saving.value = true;
  error.value = '';
  result.value = null;
  try {
    const res = await api<ApiResponse<ScanResult>>('/attendance/manual-entry', {
      method: 'POST',
      body: {
        studentId: selected.value.studentId,
        reason: reason.value,
        ...(note.value ? { note: note.value } : {}),
        ...(gate.value ? { gateLocation: gate.value } : {}),
      },
    });
    result.value = { ...res.data, name: studentName(selected.value) };
    sound.play(res.data.duplicate ? 'duplicate' : res.data.logType);
    if (!res.data.duplicate) {
      // Ready for the next student; the reason usually stays the same.
      selected.value = null;
      search.value = '';
      note.value = '';
      await loadToday(1);
    }
  } catch (err) {
    const status = Number((err as { status?: unknown; statusCode?: unknown } | null)?.status ?? (err as { statusCode?: unknown } | null)?.statusCode);
    error.value = status === 404 ? t('manual_entry.student_not_found')
      : status === 409 ? t('manual_entry.student_inactive')
        : getScanErrorMessage(err, t); // 429 and the rest
    sound.play('error');
  } finally {
    saving.value = false;
  }
}

// ── Today's on-behalf entries ──
const logs = ref<ManualLog[]>([]);
const loading = ref(false);
const page = ref(1);
const pageSize = ref(15);
const total = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));

async function loadToday(toPage = 1) {
  loading.value = true;
  try {
    const query = new URLSearchParams({ manual: '1', page: String(toPage), limit: String(pageSize.value) });
    const res = await api<ApiResponse<{ logs: ManualLog[]; total: number; page: number }>>(`/attendance/scans/today?${query}`);
    logs.value = res.data.logs;
    total.value = res.data.total;
    page.value = res.data.page;
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => loadToday(1));
</script>
