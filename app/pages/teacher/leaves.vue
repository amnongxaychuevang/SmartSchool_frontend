<template>
  <div class="flex flex-col gap-4">
    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" padding="py-12" />
    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState icon="document" :title="$t('teacherPortal.no_leaves')" />
    </div>

    <!-- Computers: a compact table, 20 a page -->
    <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('teacherPortal.student_name') }}</th>
              <th>{{ $t('teacherPortal.dates') }}</th>
              <th>{{ $t('teacherPortal.reason') }}</th>
              <th>{{ $t('teacherPortal.parent') }}</th>
              <th>{{ $t('common.status') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(req, i) in list.rows.value" :key="req.leaveId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
              <td>
                <p class="text-sm font-medium text-ink whitespace-nowrap">{{ pick(req.student?.fullNameLo, req.student?.fullNameEn) }}</p>
                <p v-if="req.student?.studentCode" class="text-[11px] text-ink-subtle font-mono mt-0.5">{{ req.student.studentCode }}</p>
              </td>
              <td class="whitespace-nowrap">
                <p class="text-sm text-ink tnum">{{ fmt.date(req.startDate) }}<template v-if="req.endDate && req.endDate !== req.startDate"> – {{ fmt.date(req.endDate) }}</template></p>
                <p class="text-[11px] text-ink-subtle mt-0.5">{{ dayCount(req) }} {{ $t('parentPortal.days') }}</p>
              </td>
              <td class="min-w-[12rem] whitespace-normal">
                <p class="text-sm text-ink-muted line-clamp-2" :title="req.reason || undefined">{{ req.reason || '—' }}</p>
                <a v-if="mediaUrl(req.documentUrl)" :href="mediaUrl(req.documentUrl) || undefined" target="_blank" rel="noopener" class="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
                  {{ $t('teacherPortal.view_document') }}
                </a>
              </td>
              <td>
                <template v-if="req.parent">
                  <p class="text-sm text-ink-muted whitespace-nowrap">{{ pick(req.parent.fullNameLo, req.parent.fullNameEn) }}</p>
                  <a v-if="req.parent.phoneNumber" :href="`tel:${req.parent.phoneNumber}`" class="text-[11px] text-ink-subtle tnum whitespace-nowrap hover:text-primary">{{ req.parent.phoneNumber }}</a>
                </template>
                <span v-else class="text-sm text-ink-subtle">—</span>
              </td>
              <td><StatusBadge :status="req.status" /></td>
              <td class="text-right">
                <div v-if="req.status === 'pending'" class="inline-flex gap-2 whitespace-nowrap">
                  <button type="button" class="btn-secondary !min-h-8 !px-3 text-xs" @click="updateStatus(req.leaveId, 'rejected')">{{ $t('teacherPortal.reject') }}</button>
                  <button type="button" class="btn-primary !min-h-8 !px-3 text-xs" @click="updateStatus(req.leaveId, 'approved')">{{ $t('teacherPortal.approve') }}</button>
                </div>
                <span v-else-if="req.approver" class="inline-block max-w-[9rem] text-xs text-ink-subtle">{{ $t('teacherPortal.processed_by') }} {{ pick(req.approver.fullNameLo, req.approver.fullNameEn) }}</span>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PagedListFooter :list="list" />
    </section>

    <!-- Phones/tablets: one card per request -->
    <template v-else>
      <!-- One card per request, as on the parent's leave page: day count, student, dates, reason -->
      <ul class="flex flex-col gap-2.5">
        <li v-for="req in list.rows.value" :key="req.leaveId" class="panel p-4 flex flex-col gap-3">
          <div class="flex items-start gap-3">
            <ValueTile :value="dayCount(req)" :caption="$t('parentPortal.days')" />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-primary truncate">
                    {{ locale === 'lo' ? req.student?.fullNameLo : req.student?.fullNameEn }}<template v-if="req.student?.studentCode"> · {{ req.student.studentCode }}</template>
                  </p>
                  <p class="text-sm font-semibold text-ink tnum">
                    {{ fmt.date(req.startDate) }}<template v-if="req.endDate && req.endDate !== req.startDate"> – {{ fmt.date(req.endDate) }}</template>
                  </p>
                </div>
                <StatusBadge class="shrink-0" :status="req.status" />
              </div>
              <p v-if="req.reason" class="mt-1 text-sm text-ink-muted break-words">{{ req.reason }}</p>
              <p v-if="req.parent" class="mt-1 text-xs text-ink-subtle truncate">
                {{ $t('teacherPortal.parent') }}: {{ locale === 'lo' ? req.parent.fullNameLo : req.parent.fullNameEn }}<template v-if="req.parent.phoneNumber"> · <a :href="`tel:${req.parent.phoneNumber}`" class="tnum hover:underline">{{ req.parent.phoneNumber }}</a></template>
              </p>
              <a v-if="mediaUrl(req.documentUrl)" :href="mediaUrl(req.documentUrl) || undefined" target="_blank" rel="noopener" class="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
                {{ $t('teacherPortal.view_document') }}
              </a>
            </div>
          </div>
          <!-- Pending: approve / reject, full width on phones -->
          <div v-if="req.status === 'pending'" class="grid grid-cols-2 gap-2 sm:flex sm:justify-end border-t border-line pt-3">
            <button type="button" class="btn-secondary h-10" @click="updateStatus(req.leaveId, 'rejected')">{{ $t('teacherPortal.reject') }}</button>
            <button type="button" class="btn-primary h-10" @click="updateStatus(req.leaveId, 'approved')">{{ $t('teacherPortal.approve') }}</button>
          </div>
          <p v-else-if="req.approver" class="text-xs text-ink-subtle text-right">
            {{ $t('teacherPortal.processed_by') }} {{ locale === 'lo' ? req.approver.fullNameLo : req.approver.fullNameEn }}
          </p>
        </li>
      </ul>
      <PagedListFooter :list="list" :bordered="false" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { usePagedList } from '../../composables/usePagedList';
import { teacherRepository } from '../../infrastructure/api/TeacherRepository';
import type { LeaveRequest } from '../../domain/models/School';
import { useI18n } from 'vue-i18n';

definePageMeta({ layout: 'teacher' });

const { t, locale } = useI18n();
const mediaUrl = useMediaUrl();
const dialog = useDialog();
const fmt = useFormat();
useHead({ title: computed(() => `${t('teacherPortal.leave_approvals')} — Teacher Portal`) });

// Pages of 20 on the web, 30 at a time as the app scrolls.
const list = usePagedList<LeaveRequest>((page, limit) => teacherRepository.getLeaveRequestPage({ page, limit }));

onMounted(() => {
  list.reload();
});

const updateStatus = (leaveId: number, status: 'approved' | 'rejected') => {
  dialog.confirm({
    message: t(status === 'approved' ? 'leave_ui.confirm_approve' : 'leave_ui.confirm_reject'),
    confirmLabel: t(status === 'approved' ? 'teacherPortal.approve' : 'teacherPortal.reject'),
    tone: status === 'approved' ? 'primary' : 'danger',
    successMessage: t(status === 'approved' ? 'toast.approved' : 'toast.rejected', { name: t('entity.leave_request') }),
    onConfirm: async () => {
      await teacherRepository.updateLeaveRequestStatus(leaveId, status);
      // Web: stay on this page; app: start the list again from the top.
      await (list.isApp.value ? list.reload() : list.load(list.page.value));
    },
  });
};

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';

// Days off, counting both the first and the last day.
const dayCount = (leave: LeaveRequest) => {
  const start = new Date(String(leave.startDate).slice(0, 10));
  const end = new Date(String(leave.endDate || leave.startDate).slice(0, 10));
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
};
</script>
