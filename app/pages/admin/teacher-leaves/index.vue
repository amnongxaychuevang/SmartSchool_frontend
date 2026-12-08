<template>
  <div class="flex flex-col gap-6">
    <!-- Header + Search / Filters -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('teacher_leave.search_ph')" :aria-label="$t('teacher_leave.search_ph')" @input="onSearch" @clear="load(1)" />
      <AppSelect v-model="status" class="input-field w-full sm:w-44" :aria-label="$t('leave_admin.col_status')" @change="load(1)">
        <option value="all">{{ $t('leave_admin.tab_all') }}</option>
        <option value="pending">{{ $t('status.pending') }}</option>
        <option value="approved">{{ $t('status.approved') }}</option>
        <option value="rejected">{{ $t('status.rejected') }}</option>
      </AppSelect>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !rows.length" />
      <EmptyState v-else-if="!rows.length" :title="$t('teacher_leave.empty')" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center whitespace-nowrap">#</th>
              <th class="whitespace-nowrap">{{ $t('teacher_leave.col_teacher') }}</th>
              <th class="whitespace-nowrap">{{ $t('teacher_leave.type') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_dates') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_reason') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_requested') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_status') }}</th>
              <th class="text-right whitespace-nowrap">{{ $t('leave_admin.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(l, i) in rows" :key="l.leaveId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td class="whitespace-nowrap">
                <div class="flex items-center gap-2">
                  <PersonAvatar :name="pick(l.teacher.user.fullNameLo, l.teacher.user.fullNameEn)" :photo-url="l.teacher.user.avatarUrl" size="xs" />
                  <div>
                    <p class="text-xs font-semibold leading-tight">{{ pick(l.teacher.user.fullNameLo, l.teacher.user.fullNameEn) }}</p>
                    <p class="text-[11px] text-ink-muted tnum leading-tight">{{ l.teacher.employeeCode }}</p>
                  </div>
                </div>
              </td>
              <td class="text-xs whitespace-nowrap">{{ $t(`teacher_leave.type_${l.leaveType}`) }}</td>
              <td class="whitespace-nowrap">
                <p class="text-xs tnum leading-tight">{{ f.date(l.startDate) }} – {{ f.date(l.endDate) }}</p>
                <p class="text-[11px] text-ink-muted leading-tight">{{ $t('leave_admin.days', { count: dayCount(l) }) }}</p>
              </td>
              <td class="max-w-xs">
                <p class="text-xs line-clamp-1 whitespace-normal leading-tight" :title="l.reason || ''">{{ l.reason || '—' }}</p>
                <a v-if="mediaUrl(l.documentUrl)" :href="mediaUrl(l.documentUrl) || undefined" target="_blank" rel="noopener" class="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
                  {{ $t('common.view_document') }}
                </a>
              </td>
              <td class="text-xs text-ink-muted whitespace-nowrap tnum">{{ f.dateTime(l.requestedAt) }}</td>
              <td class="whitespace-nowrap">
                <StatusBadge :status="l.status" />
                <p v-if="l.decider" class="text-[10px] text-ink-subtle mt-0.5">{{ pick(l.decider.fullNameLo, l.decider.fullNameEn) }}</p>
              </td>
              <td class="text-right whitespace-nowrap">
                <template v-if="l.status === 'pending'">
                  <div class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      class="w-8 h-8 rounded-lg border border-danger-line bg-danger-soft text-danger hover:bg-danger/15 flex items-center justify-center transition-colors"
                      :title="$t('leave_admin.reject')"
                      :aria-label="$t('leave_admin.reject')"
                      @click="decide(l, 'rejected')"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="w-8 h-8 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center transition-colors"
                      :title="$t('leave_admin.approve')"
                      :aria-label="$t('leave_admin.approve')"
                      @click="openApprove(l)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  </div>
                </template>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :loading="loading"
        :current-page="page"
        :total-pages="totalPages"
        :total="total"
        :page-size="pageSize"
        @update:page="load"
        @update:page-size="(size) => { pageSize = size; }"
      />
    </section>

    <!-- Approve: optionally let the teacher's classes out early on the leave's school days -->
    <AppModal :open="!!approving" :title="$t('teacher_leave.approve_title')" :subtitle="approving ? pick(approving.teacher.user.fullNameLo, approving.teacher.user.fullNameEn) : ''" @update:open="(v) => { if (!v) approving = null; }">
      <form id="approve-form" class="flex flex-col gap-4" @submit.prevent="submitApprove">
        <p v-if="approving" class="text-sm tnum">
          {{ f.date(approving.startDate) }} – {{ f.date(approving.endDate) }}
          <span v-if="ctx" class="text-ink-muted">· {{ $t('teacher_leave.school_days', { count: ctx.schoolDays.length }) }}</span>
        </p>
        <LoadingSpinner v-if="ctxLoading" />
        <template v-else-if="ctx">
          <fieldset class="flex flex-col gap-2">
            <legend class="text-sm font-semibold mb-1">{{ $t('teacher_leave.dismiss_title') }}</legend>
            <p class="text-xs text-ink-muted">{{ $t('teacher_leave.dismiss_hint') }}</p>
            <p v-if="!ctx.classes.length" class="text-xs text-ink-subtle">{{ $t('teacher_leave.no_classes') }}</p>
            <p v-else-if="!ctx.schoolDays.length" class="text-xs text-ink-subtle">{{ $t('teacher_leave.no_school_days') }}</p>
            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label v-for="c in ctx.classes" :key="c.classId" class="flex items-center gap-2 rounded-lg border border-line px-3 py-2 cursor-pointer hover:bg-surface-2">
                <input v-model="dismissIds" type="checkbox" :value="c.classId" class="h-4 w-4 accent-primary">
                <span class="text-sm">{{ pick(c.classNameLo, c.classNameEn) }}</span>
                <span v-if="c.homeroom" class="ml-auto text-[11px] text-ink-muted">{{ $t('teacher_leave.homeroom') }}</span>
              </label>
            </div>
          </fieldset>
          <div v-if="dismissIds.length" class="flex flex-wrap items-end gap-4">
            <FormField :label="$t('teacher_leave.dismiss_time')" required for="tl-dismiss-time">
              <TimeInput id="tl-dismiss-time" v-model="dismissAt" required class="tnum w-36" />
            </FormField>
            <label class="flex items-center gap-2 cursor-pointer pb-2">
              <input v-model="notifyParents" type="checkbox" class="h-4 w-4 accent-primary">
              <span class="text-sm">{{ $t('teacher_leave.notify_parents') }}</span>
            </label>
          </div>
          <p v-if="dismissIds.length" class="text-xs text-ink-muted">{{ $t('teacher_leave.dismiss_summary', { classes: dismissIds.length, days: ctx.schoolDays.length }) }}</p>
        </template>
        <FormField :label="$t('teacher_leave.note')" for="tl-note">
          <input id="tl-note" v-model.trim="approveNote" type="text" maxlength="255" class="input-field">
        </FormField>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="approving = null"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="approve-form" class="btn-primary" :disabled="approveSaving || ctxLoading"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ approveSaving ? $t('common.saving') : $t('leave_admin.approve') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../../infrastructure/api/types';

interface Named { fullNameEn: string; fullNameLo: string }
interface LeaveRow {
  leaveId: number; leaveType: string; startDate: string; endDate: string; reason: string | null; documentUrl?: string | null;
  status: 'pending' | 'approved' | 'rejected'; requestedAt: string;
  teacher: { employeeCode: string; user: Named & { avatarUrl: string | null } };
  decider: Named | null;
}

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const f = useFormat();
const api = useApiClient();
const mediaUrl = useMediaUrl();
const dialog = useDialog();
const toast = useToast();
useHead({ title: () => t('teacher_leave.admin_title') });

const rows = ref<LeaveRow[]>([]);
const loading = ref(false);
const status = ref<'all' | 'pending' | 'approved' | 'rejected'>(queryFilter('status', ['pending', 'approved', 'rejected', 'all'] as const, 'all'));
const search = ref('');
const page = ref(1);
const pageSize = ref(15);
const total = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const dayCount = (l: LeaveRow) => Math.round((new Date(l.endDate).getTime() - new Date(l.startDate).getTime()) / 86400000) + 1;

const load = async (toPage = 1) => {
  loading.value = true;
  try {
    const query = new URLSearchParams({ page: String(toPage), limit: String(pageSize.value) });
    if (status.value !== 'all') query.set('status', status.value);
    if (search.value.trim()) query.set('search', search.value.trim());
    const res = await api<ApiResponse<LeaveRow[]>>(`/teacher-leaves?${query}`);
    rows.value = res.data;
    total.value = res.meta?.total ?? res.data.length;
    page.value = res.meta?.page ?? toPage;
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
};

let searchTimer: ReturnType<typeof setTimeout> | undefined;
const onSearch = () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => load(1), 350);
};

const decide = (l: LeaveRow, decision: 'approved' | 'rejected') => {
  dialog.confirm({
    message: t(decision === 'approved' ? 'teacher_leave.confirm_approve' : 'teacher_leave.confirm_reject', { name: pick(l.teacher.user.fullNameLo, l.teacher.user.fullNameEn) }),
    confirmLabel: t(decision === 'approved' ? 'leave_admin.approve' : 'leave_admin.reject'),
    tone: decision === 'approved' ? 'primary' : 'danger',
    successMessage: t(decision === 'approved' ? 'toast.approved' : 'toast.rejected', { name: t('entity.leave_request') }),
    onConfirm: async () => {
      await api(`/teacher-leaves/${l.leaveId}/status`, { method: 'PUT', body: { status: decision } });
      await load(page.value);
    },
  });
};

// ── Approve ──
interface ApprovalContext { schoolDays: string[]; classes: { classId: number; classNameLo: string; classNameEn: string; homeroom: boolean }[] }
const approving = ref<LeaveRow | null>(null);
const ctx = ref<ApprovalContext | null>(null);
const ctxLoading = ref(false);
const dismissIds = ref<number[]>([]);
const dismissAt = ref('12:00');
const notifyParents = ref(true);
const approveNote = ref('');
const approveSaving = ref(false);

const openApprove = async (l: LeaveRow) => {
  approving.value = l;
  ctx.value = null;
  dismissIds.value = [];
  dismissAt.value = '12:00';
  notifyParents.value = true;
  approveNote.value = '';
  ctxLoading.value = true;
  try {
    const res = await api<ApiResponse<ApprovalContext>>(`/teacher-leaves/${l.leaveId}/approval-context`);
    ctx.value = res.data;
  } catch (err) {
    approving.value = null;
    dialog.error(getErrorMessage(err));
  } finally {
    ctxLoading.value = false;
  }
};

const submitApprove = async () => {
  if (!approving.value) return;
  approveSaving.value = true;
  try {
    const dismiss = dismissIds.value.length && ctx.value?.schoolDays.length
      ? { classIds: dismissIds.value, dismissedAt: dismissAt.value, notifyParents: notifyParents.value }
      : undefined;
    const res = await api<ApiResponse<{ dismissals: number }>>(`/teacher-leaves/${approving.value.leaveId}/status`, {
      method: 'PUT',
      body: { status: 'approved', note: approveNote.value || null, ...(dismiss ? { dismiss } : {}) },
    });
    approving.value = null;
    await load(page.value);
    if (res.data.dismissals) toast.success(t('teacher_leave.dismiss_done', { count: res.data.dismissals }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    approveSaving.value = false;
  }
};

onMounted(() => load(1));
</script>
