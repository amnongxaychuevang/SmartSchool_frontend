<template>
  <div class="flex flex-col gap-4">
    <!-- Filters: search first, then which child -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('parent_fees.search_ph')" :aria-label="$t('parent_fees.search_ph')" />
      <ChildSelect v-model="selectedChildId" @change="loadChild" />
    </div>

    <p v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ loadError }}</p>
    <LoadingSpinner v-if="loading" />

    <template v-else-if="selectedChildId">
      <!-- Totals -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:gap-4">
        <section class="panel p-4 lg:p-5 col-span-2 sm:col-span-1 min-w-0">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_fees.outstanding') }}</p>
          <p class="mt-1 text-lg lg:text-2xl font-bold tnum" :class="totals.outstanding > 0 ? 'text-danger' : 'text-ink'">{{ fmt.kip(totals.outstanding) }}</p>
        </section>
        <section class="panel p-4 lg:p-5 min-w-0">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_fees.overdue') }}</p>
          <p class="mt-1 text-lg lg:text-2xl font-bold tnum" :class="totals.overdue > 0 ? 'text-danger' : 'text-ink'">{{ fmt.number(totals.overdue) }}</p>
        </section>
        <section class="panel p-4 lg:p-5 min-w-0">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_fees.paid_total') }}</p>
          <p class="mt-1 text-lg lg:text-2xl font-bold tnum text-success">{{ fmt.kip(totals.paid) }}</p>
        </section>
      </div>

      <div v-if="!filtered.length" class="panel">
        <EmptyState :icon="search ? 'search' : 'receipt'" :title="search ? $t('common.empty') : $t('parent_fees.empty')" />
      </div>

      <!-- Computers: one row per invoice; its receipts in the last column -->
      <section v-else-if="!isApp" class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('parent_fees.col_invoice') }}</th>
                <th>{{ $t('parent_fees.col_fee') }}</th>
                <th>{{ $t('parent_fees.col_year') }}</th>
                <th>{{ $t('parent_fees.col_due') }}</th>
                <th class="text-right">{{ $t('parent_fees.col_amount') }}</th>
                <th class="text-right">{{ $t('parent_fees.col_paid') }}</th>
                <th class="text-right">{{ $t('parent_fees.col_owed') }}</th>
                <th>{{ $t('parent_fees.col_status') }}</th>
                <th>{{ $t('parent_fees.col_receipts') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(inv, i) in filtered" :key="inv.invoiceId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                <td class="whitespace-nowrap font-mono text-xs">{{ inv.invoiceNo }}</td>
                <td class="whitespace-nowrap text-sm font-semibold">{{ feeName(inv) }}</td>
                <td class="whitespace-nowrap text-sm tnum text-ink-muted">{{ inv.feeStructure?.academicYear || '—' }}</td>
                <td class="whitespace-nowrap text-sm tnum" :class="inv.overdue ? 'text-danger font-semibold' : ''">{{ fmt.date(inv.dueDate) }}</td>
                <td class="whitespace-nowrap text-right text-sm tnum">{{ fmt.kip(inv.amountDue) }}</td>
                <td class="whitespace-nowrap text-right text-sm tnum text-success">{{ fmt.kip(inv.paidAmount) }}</td>
                <td class="whitespace-nowrap text-right text-sm tnum font-semibold" :class="inv.outstanding > 0 ? 'text-danger' : 'text-ink-subtle'">{{ inv.outstanding > 0 ? fmt.kip(inv.outstanding) : '—' }}</td>
                <td class="whitespace-nowrap"><StatusBadge :status="inv.overdue ? 'overdue' : inv.status" :label="statusText(inv)" /></td>
                <td class="whitespace-nowrap">
                  <div v-if="inv.payments?.length" class="flex flex-col gap-1">
                    <NuxtLink v-for="p in inv.payments" :key="p.paymentId" :to="`/parent/receipt/fee/${p.paymentId}`" class="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline tnum">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 14l2 2 4-4m-7 8h8a2 2 0 002-2V6a2 2 0 00-2-2H8a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      {{ p.receiptNo }} · {{ fmt.kip(p.amount) }}
                    </NuxtLink>
                  </div>
                  <span v-else class="text-ink-subtle">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Phones/tablets: one card per invoice, with its payments and their receipts -->
      <ul v-else class="flex flex-col gap-2.5">
        <li v-for="inv in filtered" :key="inv.invoiceId" class="panel overflow-hidden">
          <div class="p-4 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-ink">{{ feeName(inv) }}</p>
              <p class="text-xs text-ink-subtle tnum">{{ inv.invoiceNo }} · {{ inv.feeStructure?.academicYear }}</p>
              <p class="text-xs tnum mt-0.5" :class="inv.overdue ? 'text-danger font-semibold' : 'text-ink-muted'">{{ $t('parent_fees.due', { date: fmt.date(inv.dueDate) }) }}</p>
            </div>
            <div class="text-right shrink-0">
              <StatusBadge :status="inv.overdue ? 'overdue' : inv.status" :label="statusText(inv)" />
              <p class="mt-1 text-sm font-bold tnum" :class="inv.outstanding > 0 ? 'text-danger' : 'text-ink'">
                {{ inv.outstanding > 0 ? fmt.kip(inv.outstanding) : fmt.kip(inv.amountDue) }}
              </p>
            </div>
          </div>
          <ul v-if="inv.payments?.length" class="border-t border-line divide-y divide-line bg-surface-2/40">
            <li v-for="p in inv.payments" :key="p.paymentId" class="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span class="tnum">{{ fmt.date(p.paidAt) }} · <b class="text-ink">{{ fmt.kip(p.amount) }}</b></span>
              <NuxtLink :to="`/parent/receipt/fee/${p.paymentId}`" class="btn-secondary min-h-8 px-3 text-xs">{{ $t('receipt.view') }}</NuxtLink>
            </li>
          </ul>
        </li>
      </ul>

      <p class="text-xs text-ink-subtle">{{ $t('parent_fees.how_to_pay') }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import ChildSelect from '../../components/ChildSelect.vue';
import { useAppMode } from '../../composables/useAppMode';
import LoadingSpinner from '../../components/LoadingSpinner.vue';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository } from '../../infrastructure/api/ParentRepository';
import type { Invoice } from '../../domain/models/Finance';

definePageMeta({ layout: 'parent' });

const { t, locale } = useI18n();
const fmt = useFormat();
useHead({ title: () => `${t('parent_fees.title')} — ${t('parentPortal.title')}` });

const parentStore = useParentStore();
const selectedChildId = ref<number | null>(null);
const invoices = ref<Invoice[]>([]);
const loading = ref(true);
const loadError = ref('');

const isApp = useAppMode();
const search = ref('');
// Search over invoice number, fee name and year (all of a child's invoices are loaded).
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return invoices.value;
  return invoices.value.filter((inv) => [inv.invoiceNo, feeName(inv), inv.feeStructure?.academicYear, ...(inv.payments ?? []).map((p) => p.receiptNo)]
    .filter(Boolean).join(' ').toLowerCase().includes(q));
});
const feeName = (inv: Invoice) => {
  const ft = inv.feeStructure?.feeType;
  return (ft && ((locale.value === 'lo' ? ft.nameLo : ft.nameEn) || ft.nameEn)) || inv.invoiceNo;
};
const statusText = (inv: Invoice) => (inv.overdue ? t('parent_fees.status_overdue') : t(`parent_fees.status_${inv.status}`));

const totals = computed(() => ({
  outstanding: invoices.value.reduce((s, i) => s + i.outstanding, 0),
  overdue: invoices.value.filter((i) => i.overdue).length,
  paid: invoices.value.reduce((s, i) => s + i.paidAmount, 0),
}));

async function loadChild() {
  if (!selectedChildId.value) return;
  loadError.value = '';
  try {
    invoices.value = await parentRepository.getChildInvoices(selectedChildId.value);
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
