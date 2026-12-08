<template>
  <div class="flex flex-col gap-4">
    <!-- Search first, request button on the right -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('leave_ui.search_ph')" :aria-label="$t('leave_ui.search_ph')" @input="onSearch" @clear="list.reload()" />
      <!-- Phones: a "+" in the app bar; computers: this button on the right -->
      <AppBarAction class="lg:ml-auto" :label="$t('parentPortal.request_leave')" :disabled="!parentStore.children.length" @click="openModal" />
    </div>

    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-12" />

    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'calendar'" :title="search ? $t('common.empty') : $t('parentPortal.no_leaves')" />
    </div>

    <!-- Computers: a table -->
    <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('leave_admin.col_student') }}</th>
              <th>{{ $t('leave_admin.col_dates') }}</th>
              <th class="text-center">{{ $t('leave_admin.col_days') }}</th>
              <th>{{ $t('leave_admin.col_reason') }}</th>
              <th>{{ $t('leave_ui.col_document') }}</th>
              <th>{{ $t('leave_admin.col_requested') }}</th>
              <th>{{ $t('leave_admin.col_status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(leave, i) in list.rows.value" :key="leave.leaveId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
              <td class="whitespace-nowrap text-sm font-semibold">{{ leave.student ? childName(leave.student) : '—' }}</td>
              <td class="whitespace-nowrap text-sm tnum">
                {{ fmt.date(leave.startDate) }}<template v-if="leave.endDate && leave.endDate !== leave.startDate"> – {{ fmt.date(leave.endDate) }}</template>
              </td>
              <td class="whitespace-nowrap text-center text-sm tnum text-ink-muted">{{ $t('leave_admin.days', { count: dayCount(leave) }) }}</td>
              <td class="max-w-sm">
                <p class="text-sm line-clamp-2 whitespace-normal" :title="leave.reason || ''">{{ leave.reason || '—' }}</p>
              </td>
              <td class="whitespace-nowrap">
                <a v-if="mediaUrl(leave.documentUrl)" :href="mediaUrl(leave.documentUrl) || undefined" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
                  {{ $t('common.view_document') }}
                </a>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="whitespace-nowrap text-xs text-ink-muted tnum">{{ fmt.dateTime(leave.requestedAt) }}</td>
              <td class="whitespace-nowrap"><StatusBadge :status="leave.status" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PagedListFooter :list="list" />
    </section>

    <!-- Phones/tablets: one card per request -->
    <template v-else>
      <ul class="flex flex-col gap-2.5">
        <li v-for="leave in list.rows.value" :key="leave.leaveId" class="panel p-4 flex items-start gap-3">
          <ValueTile :value="dayCount(leave)" :caption="$t('parentPortal.days')" />
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p v-if="parentStore.children.length > 1 && leave.student" class="text-xs font-semibold text-primary truncate">{{ childName(leave.student) }}</p>
                <p class="text-sm font-semibold text-ink tnum">
                  {{ fmt.date(leave.startDate) }}<template v-if="leave.endDate && leave.endDate !== leave.startDate"> – {{ fmt.date(leave.endDate) }}</template>
                </p>
              </div>
              <StatusBadge :status="leave.status" />
            </div>
            <p v-if="leave.reason" class="mt-1 text-sm text-ink-muted break-words">{{ leave.reason }}</p>
            <a v-if="mediaUrl(leave.documentUrl)" :href="mediaUrl(leave.documentUrl) || undefined" target="_blank" rel="noopener" class="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
              {{ $t('common.view_document') }}
            </a>
          </div>
        </li>
      </ul>
      <PagedListFooter :list="list" />
    </template>

    <!-- Request form: which child, dates, reason, certificate photo -->
    <AppModal v-model:open="modal.open" :title="$t('parentPortal.request_leave')">
      <form id="leave-form" class="flex flex-col gap-4" @submit.prevent="submit">
        <FormField v-if="parentStore.children.length > 1" v-slot="{ id }" :label="$t('leave_ui.student')" required>
          <AppSelect :id="id" v-model="modal.form.studentId" required class="input-field">
            <option :value="null" disabled>{{ $t('parentPortal.select_child') }}</option>
            <option v-for="child in parentStore.children" :key="child.studentId" :value="child.studentId">{{ childName(child) }}</option>
          </AppSelect>
        </FormField>
        <div class="grid grid-cols-2 gap-3">
          <FormField v-slot="{ id }" :label="$t('parentPortal.start_date')" required>
            <DateInput :id="id" v-model="modal.form.startDate" required />
          </FormField>
          <FormField v-slot="{ id }" :label="$t('parentPortal.end_date')" required>
            <DateInput :id="id" v-model="modal.form.endDate" required :min="modal.form.startDate || undefined" />
          </FormField>
        </div>
        <FormField v-slot="{ id }" :label="$t('parentPortal.reason')" required>
          <textarea :id="id" v-model="modal.form.reason" required rows="3" class="input-field" :placeholder="$t('leave_ui.ph_reason')" />
        </FormField>
        <div class="flex flex-col gap-1.5">
          <span class="text-sm font-semibold text-ink">{{ $t('leave_ui.document') }}</span>
          <ImagePickBox id="leave-doc" v-model="modal.file" :label="$t('leave_ui.upload_document')" />
        </div>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="modal.saving" @click="modal.open = false">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" form="leave-form" class="btn-primary" :disabled="modal.saving">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4l17.45-7.48a1 1 0 000-1.84L3.4 3.6a.993.993 0 00-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" /></svg>
          {{ modal.saving ? $t('common.saving') : $t('chat.send') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository } from '../../infrastructure/api/ParentRepository';
import { usePagedList } from '../../composables/usePagedList';
import type { LeaveRequest } from '../../domain/models/School';
import StatusBadge from '../../components/StatusBadge.vue';
import AppModal from '../../components/AppModal.vue';
import ImagePickBox from '../../components/ImagePickBox.vue';

const { t, locale } = useI18n();
const dialog = useDialog();
const toast = useToast();
const fmt = useFormat();
const mediaUrl = useMediaUrl();

definePageMeta({ layout: 'parent' });
useHead({ title: computed(() => `${t('parentPortal.leave_requests')} — ${t('parentPortal.title')}`) });

const parentStore = useParentStore();
// All children's requests together. Pages of 20 on the web, 30 at a time as the app scrolls.
const search = ref('');
const list = usePagedList<LeaveRequest>((page, limit) =>
  parentRepository.getAllLeaveRequestPage({ page, limit, search: search.value.trim() || undefined }));

// Search as the parent types, after a short pause.
let searchTimer: ReturnType<typeof setTimeout> | undefined;
const onSearch = () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => list.reload(), 300);
};

const emptyForm = () => ({ studentId: null as number | null, startDate: '', endDate: '', reason: '' });
const modal = reactive({ open: false, saving: false, file: null as File | null, form: emptyForm() });

const childName = (c: { fullNameLo?: string | null; fullNameEn?: string | null }) =>
  (locale.value === 'lo' ? c.fullNameLo || c.fullNameEn : c.fullNameEn || c.fullNameLo) || '';

// Days covered by a request, counting both the first and the last day.
const dayCount = (leave: LeaveRequest) => {
  const start = new Date(String(leave.startDate).slice(0, 10));
  const end = new Date(String(leave.endDate || leave.startDate).slice(0, 10));
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
};

onMounted(async () => {
  if (parentStore.children.length === 0) await parentStore.fetchChildren();
  list.reload();
});

const openModal = () => {
  modal.form = emptyForm();
  // One child: nothing to choose.
  if (parentStore.children.length === 1) modal.form.studentId = parentStore.children[0]!.studentId;
  modal.file = null;
  modal.open = true;
};

const submit = async () => {
  if (!modal.form.studentId) return;
  modal.saving = true;
  try {
    const documentUrl = modal.file ? await parentRepository.uploadLeaveDocument(modal.file) : undefined;
    await parentStore.createLeaveRequest(modal.form.studentId, {
      startDate: modal.form.startDate,
      endDate: modal.form.endDate,
      reason: modal.form.reason,
      documentUrl,
    });
    modal.open = false;
    toast.success(t('toast.sent', { name: t('entity.leave_request') }));
    list.reload();
  } catch (err) {
    dialog.error(getErrorMessage(err, t('common.submit_failed')));
  } finally {
    modal.saving = false;
  }
};
</script>
