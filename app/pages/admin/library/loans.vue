<template>
  <div class="flex flex-col gap-5">
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput
        v-model="loanSearch"
        class="w-full sm:w-80"
        :placeholder="$t('library.search_loans_ph')"
        @input="onLoanSearch"
        @clear="onLoanSearch"
      />
      <AppSelect v-model="loanStatusFilter" class="input-field w-full sm:w-44" :aria-label="$t('library.col_status')" @change="loanPage = 1; fetchLoans()">
        <option value="">{{ $t('library.all_status') }}</option>
        <option value="borrowed">{{ $t('library.borrowed_status') }}</option>
        <option value="overdue">{{ $t('library.overdue_status') }}</option>
        <option value="returned">{{ $t('library.returned_status') }}</option>
      </AppSelect>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th class="w-10" />
              <th>{{ $t('library.col_student') }}</th>
              <th>{{ $t('library.col_title') }}</th>
              <th>{{ $t('library.col_isbn') }}</th>
              <th>{{ $t('library.col_borrowed_date') }}</th>
              <th>{{ $t('library.col_due_date') }}</th>
              <th>{{ $t('library.col_status') }}</th>
              <th v-if="canManage" class="text-right">{{ $t('library.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!loans.length" :colspan="canManage ? 9 : 8" :title="$t('library.empty_loans')" />
            <tr v-for="(l, i) in loans" :key="l.loanId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (loanPage - 1) * PAGE_SIZE + i + 1 }}</td>
              <td>
                <PersonAvatar :name="pick(l.student.fullNameLo, l.student.fullNameEn)" :photo-url="l.student.photoUrl" size="sm" />
              </td>
              <td class="whitespace-nowrap">
                <p class="font-semibold text-sm text-ink leading-tight">{{ pick(l.student.fullNameLo, l.student.fullNameEn) }}</p>
                <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ l.student.studentCode }}</p>
              </td>
              <td>
                <div class="flex items-center gap-2.5">
                  <BookCover :url="l.book.coverUrl" />
                  <span class="font-semibold text-sm text-ink">{{ bookTitle(l.book) }}</span>
                </div>
              </td>
              <td class="text-xs tnum text-ink-muted whitespace-nowrap">{{ l.book.isbn || '—' }}</td>
              <td class="text-sm tnum text-ink-muted whitespace-nowrap">{{ formatDate(l.borrowedDate) }}</td>
              <td class="text-sm tnum whitespace-nowrap" :class="l.isOverdue ? 'text-danger font-semibold' : 'text-ink'">
                {{ formatDate(l.dueDate) }}
                <span v-if="l.renewCount" class="block text-[11px] font-normal text-ink-subtle">{{ $t('library.renewed_times', { count: l.renewCount }) }}</span>
              </td>
              <td><span :class="loanStatusBadge(l)">{{ loanStatusLabel(l) }}</span></td>
              <td v-if="canManage" class="text-right whitespace-nowrap">
                <template v-if="!l.returnedDate && l.status !== 'lost'">
                  <button v-if="(l.renewCount || 0) < MAX_RENEWALS" type="button" class="btn-secondary text-xs px-3 py-1 mr-2" @click="renewLoan(l)">
                    {{ $t('library.renew') }}
                  </button>
                  <button type="button" class="btn-primary text-xs px-3 py-1" @click="returnBook(l.loanId)">
                    {{ $t('library.return_book') }}
                  </button>
                </template>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :current-page="loanPage" :total-pages="loanPages" :total="loanTotal" :page-size="PAGE_SIZE" @update:page="(p) => { loanPage = p; fetchLoans(); }" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import BookCover from '../../../components/library/BookCover.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.libraryLoans') });
const dialog = useDialog();
const apiClient = useApiClient();
const { pick, bookTitle, formatDate, orLibraryError } = useLibrary();
const authStore = useAuthStore();
const canManage = computed(() => hasPermission(authStore.permissions, 'library.manage'));

const PAGE_SIZE = LIBRARY_PAGE_SIZE;
// Mirrors the server's limit (LibraryRepository.MAX_RENEWALS); the server is the one that enforces it.
const MAX_RENEWALS = 2;
const RENEW_DAYS = 14;

const loans = ref<any[]>([]);
const loanSearch = ref('');
const loanStatusFilter = ref(queryFilter('status', ['borrowed', 'overdue', 'returned'] as const, ''));
const loanPage = ref(1);
const loanTotal = ref(0);
const loanPages = ref(1);

const fetchLoans = async () => {
  try {
    const query: Record<string, string | number> = { page: loanPage.value, limit: PAGE_SIZE };
    if (loanStatusFilter.value) query.status = loanStatusFilter.value;
    if (loanSearch.value.trim()) query.search = loanSearch.value.trim();
    const res = await apiClient<any>(API_ENDPOINTS.library.loans, { query });
    loans.value = res.data.loans;
    loanTotal.value = res.data.pagination.total;
    loanPages.value = Math.max(1, res.data.pagination.totalPages);
  } catch (err) {
    console.error('Error fetching loans:', err);
  }
};

let searchTimer: ReturnType<typeof setTimeout> | undefined;
function onLoanSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { loanPage.value = 1; fetchLoans(); }, 300);
}
onBeforeUnmount(() => clearTimeout(searchTimer));

const loanStatusLabel = (loan: any) => {
  if (loan.status === 'returned') return t('library.returned_status');
  if (loan.isOverdue) return t('library.overdue_status');
  return t('library.borrowed_status');
};
const loanStatusBadge = (loan: any) => {
  if (loan.status === 'returned') return 'badge-neutral';
  if (loan.isOverdue) return 'badge-danger';
  return 'badge-success';
};

const renewLoan = (loan: any) => {
  dialog.confirm({
    message: t('library.confirm_renew', { days: RENEW_DAYS }),
    successMessage: t('toast.renewed', { name: t('entity.loan') }),
    onConfirm: () => orLibraryError(async () => {
      await apiClient(`${API_ENDPOINTS.library.loans}/${loan.loanId}/renew`, { method: 'POST', body: { days: RENEW_DAYS } });
      await fetchLoans();
    }),
  });
};

const returnBook = (loanId: number) => {
  dialog.confirm({
    message: t('library.confirm_return'),
    successMessage: t('toast.returned', { name: t('entity.book') }),
    onConfirm: () => orLibraryError(async () => {
      await apiClient(`${API_ENDPOINTS.library.loans}/${loanId}/return`, { method: 'POST', body: {} });
      await fetchLoans();
    }),
  });
};

onMounted(fetchLoans);
</script>
