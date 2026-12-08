<template>
  <div class="flex flex-col gap-6">
    <!-- Header + Search / Filters -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('leave_admin.search_ph')" :aria-label="$t('leave_admin.search_ph')" @input="onSearch" @clear="load(1)" />
      <AppSelect v-model="status" class="input-field w-full sm:w-44" :aria-label="$t('leave_admin.col_status')" @change="load(1)">
        <option v-for="opt in statusOptions" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
      </AppSelect>
      <AppSelect v-model.number="classFilter" class="input-field w-full sm:w-52" :aria-label="$t('card_print.all_classes')" @change="load(1)">
        <option :value="0">{{ $t('card_print.all_classes') }}</option>
        <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
      </AppSelect>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !requests.length" />
      <EmptyState v-else-if="!requests.length" :title="$t('leave_admin.empty')" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center whitespace-nowrap">#</th>
              <th class="w-10 whitespace-nowrap" />
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_student') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_class') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_parent') }}</th>
              <th class="whitespace-nowrap">{{ $t('common.phone') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_dates') }}</th>
              <th class="whitespace-nowrap text-center">{{ $t('leave_admin.col_days') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_reason') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_requested') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_status') }}</th>
              <th class="whitespace-nowrap">{{ $t('leave_admin.col_decided_by') }}</th>
              <th class="text-right whitespace-nowrap">{{ $t('leave_admin.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(req, i) in requests" :key="req.leaveId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td class="whitespace-nowrap">
                <PersonAvatar :name="pick(req.student.fullNameLo, req.student.fullNameEn)" :photo-url="req.student.photoUrl" size="sm" />
              </td>
              <td class="whitespace-nowrap">
                <p class="text-xs font-semibold leading-tight">{{ pick(req.student.fullNameLo, req.student.fullNameEn) }}</p>
                <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ req.student.studentCode }}</p>
              </td>
              <td class="whitespace-nowrap text-xs text-ink-muted">
                {{ classOf(req) || '—' }}
              </td>
              <td class="whitespace-nowrap text-xs">
                {{ pick(req.parent?.fullNameLo, req.parent?.fullNameEn) || '—' }}
              </td>
              <td class="whitespace-nowrap text-xs text-ink-muted tnum font-mono">
                {{ req.parent?.phoneNumber || '—' }}
              </td>
              <td class="whitespace-nowrap text-xs tnum">
                {{ f.date(req.startDate) }} – {{ f.date(req.endDate) }}
              </td>
              <td class="whitespace-nowrap text-center text-xs text-ink-muted tnum">
                {{ $t('leave_admin.days', { count: dayCount(req) }) }}
              </td>
              <td class="max-w-xs">
                <p class="text-xs line-clamp-1 whitespace-normal leading-tight" :title="req.reason || ''">{{ req.reason || '—' }}</p>
                <a v-if="req.documentUrl" :href="mediaUrl(req.documentUrl) || undefined" target="_blank" rel="noopener" class="text-[11px] text-primary-ink hover:underline">{{ $t('common.view_document') }}</a>
              </td>
              <td class="text-xs text-ink-muted whitespace-nowrap tnum">{{ f.dateTime(req.requestedAt) }}</td>
              <td class="whitespace-nowrap">
                <StatusBadge :status="req.status" />
              </td>
              <td class="text-xs whitespace-nowrap" :class="req.approver ? '' : 'text-ink-subtle'">{{ req.approver ? pick(req.approver.fullNameLo, req.approver.fullNameEn) : '—' }}</td>
              <td class="text-right whitespace-nowrap">
                <template v-if="req.status === 'pending'">
                  <div class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      class="w-8 h-8 rounded-lg border border-danger-line bg-danger-soft text-danger hover:bg-danger/15 flex items-center justify-center transition-colors"
                      :title="$t('leave_admin.reject')"
                      :aria-label="$t('leave_admin.reject')"
                      @click="decide(req, 'rejected')"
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
                      @click="decide(req, 'approved')"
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import type { ApiResponse } from '../../../infrastructure/api/types';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';
import type { SchoolClass } from '../../../domain/models/SchoolClass';

interface LeaveRow {
  leaveId: number;
  startDate: string;
  endDate: string;
  reason: string | null;
  documentUrl: string | null;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  student: {
    studentCode: string; fullNameEn: string; fullNameLo: string; photoUrl: string | null;
    classStudents?: { class: { classNameEn: string; classNameLo: string } }[];
  };
  parent: { fullNameEn: string; fullNameLo: string; phoneNumber: string | null } | null;
  approver: { fullNameEn: string; fullNameLo: string } | null;
}
type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const mediaUrl = useMediaUrl();
const f = useFormat();
const api = useApiClient();
const dialog = useDialog();
useHead({ title: () => t('leave_admin.title') });

const requests = ref<LeaveRow[]>([]);
const loading = ref(false);
const status = ref<StatusTab>(queryFilter('status', ['pending', 'approved', 'rejected', 'all'] as const, 'all'));
const search = ref('');
const classFilter = ref(0);
const classes = ref<SchoolClass[]>([]);
const page = ref(1);
const pageSize = ref(15);
const total = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));

const statusOptions = computed<{ id: StatusTab; label: string }[]>(() => [
  { id: 'all', label: t('leave_admin.tab_all') },
  { id: 'pending', label: t('status.pending') },
  { id: 'approved', label: t('status.approved') },
  { id: 'rejected', label: t('status.rejected') },
]);

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const classOf = (req: LeaveRow) => {
  const cls = req.student.classStudents?.[0]?.class;
  return cls ? pick(cls.classNameLo, cls.classNameEn) : '';
};
// Calendar days, both ends included.
const dayCount = (req: LeaveRow) => Math.round((new Date(req.endDate).getTime() - new Date(req.startDate).getTime()) / 86400000) + 1;

const load = async (toPage = 1) => {
  loading.value = true;
  try {
    const query = new URLSearchParams({ page: String(toPage), limit: String(pageSize.value) });
    if (status.value !== 'all') query.set('status', status.value);
    if (search.value.trim()) query.set('search', search.value.trim());
    if (classFilter.value) query.set('classId', String(classFilter.value));
    const res = await api<ApiResponse<{ requests: LeaveRow[]; total: number; page: number }>>(`${API_ENDPOINTS.leaveRequests.list}?${query}`);
    requests.value = res.data.requests;
    total.value = res.data.total;
    page.value = res.data.page;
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

const decide = (req: LeaveRow, decision: 'approved' | 'rejected') => {
  dialog.confirm({
    message: t(decision === 'approved' ? 'leave_ui.confirm_approve' : 'leave_ui.confirm_reject'),
    confirmLabel: t(decision === 'approved' ? 'leave_admin.approve' : 'leave_admin.reject'),
    tone: decision === 'approved' ? 'primary' : 'danger',
    successMessage: t(decision === 'approved' ? 'toast.approved' : 'toast.rejected', { name: t('entity.leave_request') }),
    onConfirm: async () => {
      await api(`${API_ENDPOINTS.leaveRequests.list}/${req.leaveId}/status`, { method: 'PUT', body: { status: decision } });
      await load(page.value);
    },
  });
};

onMounted(async () => {
  load(1);
  try {
    classes.value = (await adminRepository.getClasses({ limit: 100 })).classes || [];
  } catch {
    // The class filter is optional; the list works without it.
  }
});
</script>
