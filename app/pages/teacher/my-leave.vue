<template>
  <div class="flex flex-col gap-4">
    <!-- Computers: the request button above the table; the app shows a "+" in the app bar instead -->
    <div class="hidden lg:flex justify-end">
      <AppBarAction :label="$t('teacher_leave.request')" @click="openForm" />
    </div>

    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" padding="py-12" />
    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState icon="document" :title="$t('teacher_leave.empty_mine')" />
    </div>

    <!-- Computers: a compact table, 20 a page -->
    <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('teacher_leave.type') }}</th>
              <th>{{ $t('leave_admin.col_dates') }}</th>
              <th>{{ $t('leave_admin.col_reason') }}</th>
              <th>{{ $t('leave_admin.col_status') }}</th>
              <th>{{ $t('leave_admin.col_decided_by') }}</th>
              <th class="text-right">{{ $t('leave_admin.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(l, i) in list.rows.value" :key="l.leaveId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
              <td class="text-sm font-medium text-ink whitespace-nowrap">{{ $t(`teacher_leave.type_${l.leaveType}`) }}</td>
              <td class="whitespace-nowrap">
                <p class="text-sm text-ink tnum">{{ f.date(l.startDate) }}<template v-if="l.endDate && l.endDate !== l.startDate"> – {{ f.date(l.endDate) }}</template></p>
                <p class="text-[11px] text-ink-subtle mt-0.5">{{ dayCount(l) }} {{ $t('parentPortal.days') }}</p>
              </td>
              <td class="min-w-[12rem] whitespace-normal">
                <p class="text-sm text-ink-muted line-clamp-2" :title="l.reason || undefined">{{ l.reason || '—' }}</p>
                <a v-if="mediaUrl(l.documentUrl)" :href="mediaUrl(l.documentUrl) || undefined" target="_blank" rel="noopener" class="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
                  {{ $t('common.view_document') }}
                </a>
              </td>
              <td><StatusBadge :status="l.status" /></td>
              <td class="text-sm text-ink-muted">
                <template v-if="l.status !== 'pending'">
                  <p class="whitespace-nowrap">{{ l.decider ? pick(l.decider.fullNameLo, l.decider.fullNameEn) : '—' }}</p>
                  <p v-if="l.decisionNote" class="text-[11px] text-ink-subtle mt-0.5">{{ l.decisionNote }}</p>
                </template>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="text-right">
                <button v-if="l.status === 'pending'" type="button" class="btn-secondary !min-h-8 !px-3 text-xs whitespace-nowrap" @click="cancel(l)">{{ $t('teacher_leave.cancel') }}</button>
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
      <!-- One card per request, as on the parent's leave page: day count, type, dates, reason -->
      <ul class="flex flex-col gap-2.5">
        <li v-for="l in list.rows.value" :key="l.leaveId" class="panel p-4 flex flex-col gap-3">
          <div class="flex items-start gap-3">
            <ValueTile :value="dayCount(l)" :caption="$t('parentPortal.days')" />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-primary truncate">{{ $t(`teacher_leave.type_${l.leaveType}`) }}</p>
                  <p class="text-sm font-semibold text-ink tnum">
                    {{ f.date(l.startDate) }}<template v-if="l.endDate && l.endDate !== l.startDate"> – {{ f.date(l.endDate) }}</template>
                  </p>
                </div>
                <StatusBadge class="shrink-0" :status="l.status" />
              </div>
              <p v-if="l.reason" class="text-sm text-ink-muted mt-1 whitespace-pre-line break-words">{{ l.reason }}</p>
              <a v-if="mediaUrl(l.documentUrl)" :href="mediaUrl(l.documentUrl) || undefined" target="_blank" rel="noopener" class="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.17 7.17 8.9 13.44a2 2 0 1 0 2.83 2.83l6.36-6.36a4 4 0 0 0-5.66-5.66l-6.36 6.36a6 6 0 1 0 8.49 8.49L20.5 13" /></svg>
                {{ $t('common.view_document') }}
              </a>
              <p v-if="l.status !== 'pending'" class="text-xs text-ink-subtle mt-1">
                {{ $t('teacher_leave.decided_by', { name: l.decider ? pick(l.decider.fullNameLo, l.decider.fullNameEn) : '—' }) }}
                <template v-if="l.decisionNote"> · {{ l.decisionNote }}</template>
              </p>
            </div>
          </div>
          <div v-if="l.status === 'pending'" class="flex justify-end border-t border-line pt-3">
            <button type="button" class="btn-secondary h-10 w-full sm:w-auto" @click="cancel(l)">{{ $t('teacher_leave.cancel') }}</button>
          </div>
        </li>
      </ul>
      <PagedListFooter :list="list" :bordered="false" />
    </template>

    <AppModal :open="formOpen" :title="$t('teacher_leave.request')" @update:open="formOpen = $event">
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <FormField :label="$t('teacher_leave.type')" required for="tl-type">
          <AppSelect id="tl-type" v-model="form.leaveType" class="input-field" required>
            <option v-for="type in TYPES" :key="type" :value="type">{{ $t(`teacher_leave.type_${type}`) }}</option>
          </AppSelect>
        </FormField>
        <div class="grid grid-cols-2 gap-3 sm:gap-4">
          <FormField :label="$t('teacher_leave.start')" required for="tl-start">
            <DateInput id="tl-start" v-model="form.startDate" required />
          </FormField>
          <FormField :label="$t('teacher_leave.end')" required for="tl-end">
            <DateInput id="tl-end" v-model="form.endDate" required :min="form.startDate" />
          </FormField>
        </div>
        <div>
          <label for="tl-reason" class="block mb-1.5 text-sm font-semibold">{{ $t('leave_admin.col_reason') }}</label>
          <textarea id="tl-reason" v-model.trim="form.reason" class="input-field" rows="3" maxlength="2000" />
        </div>
        <!-- A photo of a supporting document, e.g. a medical certificate for sick leave -->
        <div class="flex flex-col gap-1.5">
          <span class="text-sm font-semibold text-ink">{{ $t('teacher_leave.document') }}</span>
          <ImagePickBox id="tl-doc" v-model="file" :label="$t('teacher_leave.upload_document')" />
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" class="btn-secondary" @click="formOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
          <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? $t('common.loading') : $t('teacher_leave.submit') }}</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { usePagedList } from '../../composables/usePagedList';
import { useApiClient } from '../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../infrastructure/api/types';
import ImagePickBox from '../../components/ImagePickBox.vue';

const TYPES = ['sick', 'personal', 'annual', 'maternity', 'other'] as const;
type LeaveType = (typeof TYPES)[number];
interface TeacherLeave {
  leaveId: number; leaveType: LeaveType; startDate: string; endDate: string; reason: string | null; documentUrl: string | null;
  status: 'pending' | 'approved' | 'rejected'; decisionNote: string | null;
  decider: { fullNameEn: string; fullNameLo: string } | null;
}

definePageMeta({ layout: 'teacher' });
const { t, locale } = useI18n();
const f = useFormat();
const api = useApiClient();
const mediaUrl = useMediaUrl();
const dialog = useDialog();
const toast = useToast();
useHead({ title: () => `${t('teacher_leave.my_title')} — Teacher Portal` });

// My leaves: pages of 20 on the web, 30 at a time as the app scrolls.
const list = usePagedList<TeacherLeave>(async (page, limit) => {
  const res = await api<ApiResponse<{ items: TeacherLeave[]; total: number }>>('/teacher-leaves/me', { query: { page, limit } });
  return res.data;
});
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const dayCount = (l: TeacherLeave) => Math.round((new Date(l.endDate).getTime() - new Date(l.startDate).getTime()) / 86400000) + 1;

const load = async () => {
  await list.reload();
  if (list.error.value) dialog.error(getErrorMessage(list.error.value));
};

const formOpen = ref(false);
const saving = ref(false);
const today = () => new Date().toLocaleDateString('en-CA');
const form = reactive({ leaveType: 'personal' as LeaveType, startDate: today(), endDate: today(), reason: '' });
/** The document photo picked in the form; uploaded on submit. */
const file = ref<File | null>(null);
const openForm = () => {
  Object.assign(form, { leaveType: 'personal', startDate: today(), endDate: today(), reason: '' });
  file.value = null;
  formOpen.value = true;
};

const submit = async () => {
  saving.value = true;
  try {
    let documentUrl: string | undefined;
    if (file.value) {
      const body = new FormData();
      body.append('file', file.value);
      documentUrl = (await api<ApiResponse<{ url: string }>>('/uploads/leave-document', { method: 'POST', body })).data.url;
    }
    await api('/teacher-leaves/me', { method: 'POST', body: { ...form, reason: form.reason || null, documentUrl } });
    formOpen.value = false;
    toast.success(t('teacher_leave.submitted'));
    await load();
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
};

const cancel = (l: TeacherLeave) => {
  dialog.confirm({
    message: t('teacher_leave.confirm_cancel'),
    tone: 'danger',
    confirmLabel: t('teacher_leave.cancel'),
    successMessage: t('toast.cancelled', { name: t('entity.leave_request') }),
    onConfirm: async () => {
      await api(`/teacher-leaves/me/${l.leaveId}`, { method: 'DELETE' });
      await load();
    },
  });
};

onMounted(load);
</script>
