<template>
  <div class="flex flex-col gap-6">
    <!-- Header + Search / Filters -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
      <SearchInput v-model="searchInput" class="w-full sm:w-80" :placeholder="$t('cards_admin.search')" :aria-label="$t('cards_admin.search')" @input="handleSearch" @clear="clearSearch" />
      <AppSelect v-model="statusFilter" class="input-field w-full sm:w-44" :aria-label="$t('common.status')" @change="handleFilter">
        <option value="">{{ $t('cards_admin.all_status') }}</option>
        <option v-for="s in statuses" :key="s" :value="s">{{ $t(`status.${s}`) }}</option>
      </AppSelect>
      <AppSelect v-model.number="classFilter" class="input-field w-full sm:w-52" :aria-label="$t('card_print.all_classes')" @change="handleClassFilter">
        <option :value="0">{{ $t('card_print.all_classes') }}</option>
        <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ locale === 'lo' ? c.classNameLo : c.classNameEn }}</option>
      </AppSelect>
      <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-auto">
        <NuxtLink to="/admin/cards/print" class="btn-secondary flex-1 sm:flex-none flex items-center justify-center gap-1.5 font-semibold text-teal-600 dark:text-teal-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <span>{{ $t('card_print.title') }}</span>
        </NuxtLink>
        <ExportButton path="/cards/export" permission="cards.export" :filters="{ search: searchInput, status: statusFilter, classId: classFilter || '' }" file-base="student-cards" class="flex-1 sm:flex-none" :disabled="!academicsStore.cardsTotal" />
        <button type="button" class="btn-primary flex-1 sm:flex-none" @click="openCreate">{{ $t('cards_admin.issue') }}</button>
      </div>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="academicsStore.cardsLoading" />
      <EmptyState v-else-if="!academicsStore.cards.length" :title="$t('cards_admin.empty')" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th class="whitespace-nowrap">{{ $t('cards_admin.col_uid') }}</th>
              <th class="w-10 whitespace-nowrap" />
              <th class="whitespace-nowrap">{{ $t('cards_admin.col_student') }}</th>
              <th class="whitespace-nowrap">{{ $t('common.status') }}</th>
              <th class="whitespace-nowrap">{{ $t('cards_admin.col_issued') }}</th>
              <th class="whitespace-nowrap">{{ $t('cards_admin.col_expires') }}</th>
              <th class="whitespace-nowrap">{{ $t('cards_admin.col_notes') }}</th>
              <th class="text-right whitespace-nowrap">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(card, i) in academicsStore.cards" :key="card.cardId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (academicsStore.cardsPage - 1) * CARDS_PER_PAGE + i + 1 }}</td>
              <td class="font-mono text-xs font-semibold text-primary-ink whitespace-nowrap">{{ card.cardUid }}</td>
              <td class="whitespace-nowrap">
                <PersonAvatar :name="studentName(card)" :photo-url="card.student && card.student.photoUrl" size="sm" />
              </td>
              <td class="whitespace-nowrap">
                <p class="text-xs font-semibold leading-tight">{{ studentName(card) }}</p>
                <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ (card.student && card.student.studentCode) || '—' }}</p>
              </td>
              <td class="whitespace-nowrap"><StatusBadge :status="card.status" /></td>
              <td class="text-xs tnum whitespace-nowrap">{{ f.date(card.issuedDate) }}</td>
              <td class="text-xs tnum whitespace-nowrap">{{ f.date(card.expiredDate) }}</td>
              <td class="text-xs max-w-xs truncate text-ink-muted whitespace-nowrap" :title="card.notes || undefined">{{ card.notes || '—' }}</td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <!-- Same look as IconButton; a link because printing opens its own page -->
                  <NuxtLink
                    :to="`/admin/cards/print?cardId=${card.cardId}`"
                    class="inline-flex items-center justify-center rounded p-1.5 text-ink-subtle transition-colors hover:bg-primary-soft hover:text-primary"
                    :title="$t('card_print.title')"
                    :aria-label="$t('card_print.title')"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                  </NuxtLink>
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openEdit(card)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="openDelete(card)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :loading="academicsStore.cardsLoading"
        :current-page="academicsStore.cardsPage"
        :total-pages="totalPages"
        :total="academicsStore.cardsTotal"
        :page-size="CARDS_PER_PAGE"
        @update:page="changePage"
      />
    </section>

    <AppModal :open="modal.open" :title="modal.cardId ? $t('cards_admin.edit') : $t('cards_admin.issue')" @update:open="modal.open = $event">
      <form id="card-form" class="flex flex-col gap-4" @submit.prevent="handleSubmit">
        <div v-if="!modal.cardId">
          <label for="c-student" class="block mb-1.5 text-sm font-semibold">{{ $t('cards_admin.student') }}</label>
          <StudentPicker v-model="modal.form.studentId" input-id="c-student" />
        </div>
        <div v-else class="grid grid-cols-2 gap-4">
          <FormField :label="$t('cards_admin.col_student')" for="c-student-name">
            <input id="c-student-name" :value="modal.studentName" disabled class="input-field">
          </FormField>
          <FormField :label="$t('cards_admin.col_student_code')" for="c-student-code">
            <input id="c-student-code" :value="modal.studentCode" disabled class="input-field font-mono">
          </FormField>
        </div>
        <FormField :label="$t('cards_admin.uid')" required for="c-uid">
          <input id="c-uid" v-model.trim="modal.form.cardUid" :disabled="!!modal.cardId" required maxlength="50" class="input-field" :placeholder="$t('cards_admin.uid_placeholder')">
        </FormField>
        <div class="grid grid-cols-2 gap-4">
          <div v-if="modal.cardId">
            <label for="c-status" class="block mb-1.5 text-sm font-semibold">{{ $t('common.status') }}</label>
            <AppSelect id="c-status" v-model="modal.form.status" class="input-field">
              <option v-for="s in statuses" :key="s" :value="s">{{ $t(`status.${s}`) }}</option>
            </AppSelect>
          </div>
          <FormField :label="$t('cards_admin.expires')" for="c-exp">
            <input id="c-exp" v-model="modal.form.expiredDate" type="date" class="input-field">
          </FormField>
        </div>
        <FormField :label="$t('cards_admin.notes')" for="c-notes">
          <input id="c-notes" v-model.trim="modal.form.notes" maxlength="255" class="input-field">
        </FormField>
        <p v-if="modal.error" role="alert" class="rounded border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">{{ modal.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="modal.saving" @click="modal.open = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="card-form" class="btn-primary" :disabled="modal.saving || (!modal.cardId && !modal.form.studentId)">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ modal.saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </AppModal>

    <ConfirmDialog
      :open="del.open"
      tone="danger"
      :title="$t('cards_admin.delete_title')"
      :message="del.card ? $t('cards_admin.delete_msg', { uid: del.card.cardUid }) : ''"
      :confirm-label="$t('common.delete')"
      :busy="del.busy"
      :error="del.error"
      @update:open="del.open = $event"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { Card } from '../../../domain/models/Academics';
import type { SchoolClass } from '../../../domain/models/SchoolClass';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';
import { ref, reactive, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAcademicsStore, CARDS_PER_PAGE } from '../../../application/stores/academics';
import AppModal from '../../../components/AppModal.vue';
import ConfirmDialog from '../../../components/ConfirmDialog.vue';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import StudentPicker from '../../../components/StudentPicker.vue';
import { useFormat } from '../../../composables/useFormat';

definePageMeta({ layout: 'admin' });

const { t, locale } = useI18n();
const toast = useToast();
const f = useFormat();
useHead({ title: () => t('cards_admin.title') });

const academicsStore = useAcademicsStore();
const statuses = ['active', 'lost', 'deactivated'] as const;
const searchInput = ref('');
const statusFilter = ref('');
const classFilter = ref(0);
const classes = ref<SchoolClass[]>([]);
const totalPages = computed(() => Math.ceil(academicsStore.cardsTotal / CARDS_PER_PAGE));
let searchTimeout: ReturnType<typeof setTimeout>;

const studentName = (c: Card) => (locale.value === 'lo' ? c.student?.fullNameLo : c.student?.fullNameEn) || c.student?.fullNameEn || '—';

onMounted(async () => {
  academicsStore.fetchCards({ classId: 0 });
  try {
    classes.value = (await adminRepository.getClasses({ limit: 100 })).classes || [];
  } catch {
    // The class filter is optional; the list works without it.
  }
});
const handleSearch = () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => academicsStore.fetchCards({ search: searchInput.value, page: 1 }), 400);
};
const clearSearch = () => { searchInput.value = ''; academicsStore.fetchCards({ search: '', page: 1 }); };
const handleFilter = () => academicsStore.fetchCards({ status: statusFilter.value, page: 1 });
const handleClassFilter = () => academicsStore.fetchCards({ classId: classFilter.value, page: 1 });
const changePage = (page: number) => academicsStore.fetchCards({ page });

// Standard export: the server builds the file from the same filters (and audit-logs it).

// ── Issue / edit ──
const emptyForm = () => ({ cardUid: '', studentId: null as number | null, status: 'active' as Card['status'], expiredDate: '', notes: '' });
const modal = reactive({ open: false, saving: false, error: '', cardId: null as number | null, studentName: '', studentCode: '', form: emptyForm() });
const openCreate = () => Object.assign(modal, { open: true, saving: false, error: '', cardId: null, studentName: '', studentCode: '', form: emptyForm() });
const openEdit = (card: Card) => Object.assign(modal, {
  open: true, saving: false, error: '', cardId: card.cardId,
  studentName: studentName(card),
  studentCode: card.student?.studentCode ?? '',
  form: { cardUid: card.cardUid, studentId: card.studentId, status: card.status, expiredDate: card.expiredDate?.slice(0, 10) ?? '', notes: card.notes ?? '' },
});

async function handleSubmit() {
  modal.saving = true;
  modal.error = '';
  const { cardUid, studentId, status, expiredDate, notes } = modal.form;
  const optional = { ...(expiredDate ? { expiredDate } : {}), ...(notes ? { notes } : {}) };
  try {
    if (modal.cardId) await academicsStore.updateCard(modal.cardId, { status, ...optional });
    else await academicsStore.createCard({ cardUid, studentId, ...optional });
    modal.open = false;
    toast.success(t(modal.cardId ? 'toast.updated' : 'toast.created', { name: t('entity.card') }));
  } catch (err) {
    modal.error = getErrorMessage(err, t('common.error'));
  } finally {
    modal.saving = false;
  }
}

// ── Delete ──
const del = reactive({ open: false, busy: false, error: '', card: null as Card | null });
const openDelete = (card: Card) => Object.assign(del, { open: true, busy: false, error: '', card });
async function handleDelete() {
  if (!del.card) return;
  del.busy = true;
  del.error = '';
  try {
    await academicsStore.deleteCard(del.card.cardId);
    del.open = false;
    toast.success(t('toast.deleted', { name: t('entity.card') }));
  } catch (err) {
    del.error = getErrorMessage(err, t('common.error'));
  } finally {
    del.busy = false;
  }
}
</script>
