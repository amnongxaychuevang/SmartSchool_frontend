<template>
  <div class="flex flex-col gap-4">
    <!-- Filters: search first, then which child -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('parent_library.search_ph')" :aria-label="$t('parent_library.search_ph')" @input="onSearch" @clear="list.reload()" />
      <ChildSelect v-model="selectedChildId" @change="loadChild" />
    </div>

    <p v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ loadError }}</p>
    <LoadingSpinner v-if="loading" />

    <template v-else-if="selectedChildId">
      <div class="grid grid-cols-3 gap-3 lg:gap-4">
        <section class="panel p-4 lg:p-5">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_library.borrowed_now') }}</p>
          <p class="mt-1 text-2xl font-bold tnum">{{ summary.open }}</p>
        </section>
        <section class="panel p-4 lg:p-5">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_library.overdue') }}</p>
          <p class="mt-1 text-2xl font-bold tnum" :class="summary.overdue ? 'text-danger' : 'text-ink'">{{ summary.overdue }}</p>
        </section>
        <section class="panel p-4 lg:p-5">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_library.total_borrowed') }}</p>
          <p class="mt-1 text-2xl font-bold tnum">{{ summary.total }}</p>
        </section>
      </div>

      <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-10" />
      <div v-else-if="!list.rows.value.length" class="panel">
        <EmptyState :icon="search ? 'search' : 'book'" :title="search ? $t('common.empty') : $t('parent_library.empty')" />
      </div>

      <!-- Computers: a table -->
      <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('parent_library.col_book') }}</th>
                <th>{{ $t('parent_library.col_author') }}</th>
                <th>{{ $t('parent_library.col_borrowed') }}</th>
                <th>{{ $t('parent_library.col_due') }}</th>
                <th>{{ $t('parent_library.col_returned') }}</th>
                <th>{{ $t('parent_library.col_status') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(loan, i) in list.rows.value" :key="loan.loanId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
                <td class="max-w-sm">
                  <p class="text-sm font-semibold whitespace-normal">{{ pick(loan.book.titleLo, loan.book.titleEn) }}</p>
                  <p v-if="loan.renewCount" class="text-xs text-ink-muted">{{ $t('library.renewed_times', { count: loan.renewCount }) }}</p>
                </td>
                <td class="whitespace-nowrap text-sm text-ink-muted">{{ loan.book.author || '—' }}</td>
                <td class="whitespace-nowrap text-sm tnum">{{ fmt.date(loan.borrowedDate) }}</td>
                <td class="whitespace-nowrap text-sm tnum" :class="loan.status === 'overdue' ? 'text-danger font-semibold' : ''">{{ fmt.date(loan.dueDate) }}</td>
                <td class="whitespace-nowrap text-sm tnum text-ink-muted">{{ loan.returnedDate ? fmt.date(loan.returnedDate) : '—' }}</td>
                <td class="whitespace-nowrap"><StatusBadge :status="loan.status" :label="statusText(loan.status)" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <PagedListFooter :list="list" />
      </section>

      <!-- Phones/tablets: cards -->
      <template v-else>
        <ul class="flex flex-col gap-2.5">
          <li v-for="loan in list.rows.value" :key="loan.loanId" class="panel p-4 flex items-start gap-3">
            <img v-if="mediaUrl(loan.book.coverUrl)" :src="mediaUrl(loan.book.coverUrl) || undefined" alt="" class="h-14 w-10 shrink-0 rounded-md object-cover border border-line">
            <span v-else class="h-14 w-10 shrink-0 rounded-md bg-primary-soft text-primary flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.04A8.97 8.97 0 0 0 6 3.75c-1.05 0-2.06.18-3 .51v14.25A8.99 8.99 0 0 1 6 18c2.3 0 4.4.87 6 2.29m0-14.25a8.97 8.97 0 0 1 6-2.29c1.05 0 2.06.18 3 .51v14.25A8.99 8.99 0 0 0 18 18a8.97 8.97 0 0 0-6 2.29m0-14.25v14.25" /></svg>
            </span>
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <p class="text-sm font-semibold text-ink">{{ pick(loan.book.titleLo, loan.book.titleEn) }}</p>
                <StatusBadge class="shrink-0" :status="loan.status" :label="statusText(loan.status)" />
              </div>
              <p v-if="loan.book.author" class="text-xs text-ink-muted">{{ loan.book.author }}</p>
              <p class="mt-1 text-xs text-ink-muted tnum">
                <template v-if="loan.returnedDate">{{ $t('parent_library.returned_on', { date: fmt.date(loan.returnedDate) }) }}</template>
                <template v-else>{{ $t('parent_library.due_on', { date: fmt.date(loan.dueDate) }) }}<template v-if="loan.renewCount"> · {{ $t('library.renewed_times', { count: loan.renewCount }) }}</template></template>
              </p>
            </div>
          </li>
        </ul>
        <PagedListFooter :list="list" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { usePagedList } from '../../composables/usePagedList';
import ChildSelect from '../../components/ChildSelect.vue';
import { useDebounced } from '../../composables/useDebounced';
import LoadingSpinner from '../../components/LoadingSpinner.vue';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository, type ChildLoan } from '../../infrastructure/api/ParentRepository';

definePageMeta({ layout: 'parent' });

const { t, locale } = useI18n();
const fmt = useFormat();
useHead({ title: () => `${t('parent_library.title')} — ${t('parentPortal.title')}` });

const parentStore = useParentStore();
const selectedChildId = ref<number | null>(null);
const loading = ref(true);
const loadError = ref('');
const search = ref('');
const onSearch = useDebounced(() => list.reload());
const mediaUrl = useMediaUrl();

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
// Loans: pages of 20 on the web, 30 at a time as the app scrolls. The boxes count all loans (server side).
const summary = ref({ open: 0, overdue: 0, total: 0 });
const list = usePagedList<ChildLoan>(async (page, limit) => {
  const res = await parentRepository.getChildLoanPage(selectedChildId.value!, { page, limit, search: search.value.trim() || undefined });
  summary.value = res.summary;
  return res;
});
const statusText = (s: ChildLoan['status']) => t(`parent_library.status_${s}`);

async function loadChild() {
  if (!selectedChildId.value) return;
  loadError.value = '';
  try {
    await list.reload();
    if (list.error.value) loadError.value = getErrorMessage(list.error.value);
  } catch (err) {
    loadError.value = getErrorMessage(err);
  }
}

onMounted(async () => {
  try {
    await parentStore.fetchChildren();
    selectedChildId.value = parentStore.children[0]?.studentId ?? null;
    await loadChild();
  } catch (err) {
    loadError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
});
</script>
