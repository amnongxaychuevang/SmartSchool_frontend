<template>
  <div class="flex flex-col gap-5">
    <!-- Filters -->
    <div class="flex flex-wrap items-end gap-3">
      <FormField :label="$t('shop_payouts.status')" for="sp-status" class="w-full sm:w-44">
        <AppSelect id="sp-status" v-model="status" class="input-field" @change="reload">
          <option value="waiting">{{ $t('shop_payouts.waiting') }}</option>
          <option value="paid">{{ $t('shop_payouts.paid') }}</option>
          <option value="all">{{ $t('shop_payouts.all') }}</option>
        </AppSelect>
      </FormField>
      <FormField :label="$t('shop_payouts.shop')" for="sp-shop" class="w-full sm:w-60">
        <AppSelect id="sp-shop" v-model.number="shopId" class="input-field" @change="reload">
          <option :value="0">{{ $t('shop_payouts.all_shops') }}</option>
          <option v-for="s in shops" :key="s.shopId" :value="s.shopId">{{ pick(s.shopNameLo, s.shopNameEn) }}</option>
        </AppSelect>
      </FormField>
      <div class="flex flex-col gap-1.5">
        <span class="text-sm font-semibold">{{ $t('shop_payouts.dates') }}</span>
        <DateRangeFilter v-model:from="from" v-model:to="to" :max="today" @change="reload" />
      </div>
    </div>
    <p class="text-sm text-ink-muted -mt-2">{{ $t('shop_payouts.hint') }}</p>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <StatCard :title="$t('shop_payouts.day_sales')" :value="f.kip(ledger?.totals.netAmount ?? 0)" color-class="bg-primary" />
      <StatCard :title="$t('shop_payouts.day_paid')" :value="f.kip(ledger?.totals.paid ?? 0)" color-class="bg-success" />
      <StatCard :title="$t('shop_payouts.day_owed')" :value="f.kip(ledger?.totals.owed ?? 0)" color-class="bg-warning" />
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !ledger" />
      <EmptyState v-else-if="!ledger?.rows.length" :title="status === 'waiting' ? $t('shop_payouts.nothing_waiting') : $t('common.empty')" size="sm" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('shop_payouts.date') }}</th>
              <th>{{ $t('shop_payouts.shop') }}</th>
              <th>{{ $t('shop_payouts.seller') }}</th>
              <th>{{ $t('shop_payouts.phone') }}</th>
              <th class="text-right">{{ $t('shop_payouts.sales') }}</th>
              <th class="text-right">{{ $t('shop_payouts.net') }}</th>
              <th>{{ $t('shop_payouts.status') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in ledger.rows" :key="`${r.shopId}-${r.date}`">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td class="text-sm tnum whitespace-nowrap">{{ f.date(r.date) }}</td>
              <td class="text-sm font-semibold whitespace-nowrap">{{ pick(r.shopNameLo, r.shopNameEn) }}</td>
              <td class="text-sm whitespace-nowrap">{{ r.seller ? pick(r.seller.fullNameLo, r.seller.fullNameEn) : '—' }}</td>
              <td class="text-sm tnum text-ink-muted whitespace-nowrap">{{ r.seller?.phoneNumber || '—' }}</td>
              <td class="text-right tnum text-sm">
                {{ r.saleCount }}
                <span v-if="r.refundedCount" class="block text-[11px] text-ink-subtle">{{ $t('shop_payouts.refunded', { count: r.refundedCount }) }}</span>
              </td>
              <td class="text-right tnum text-sm font-bold">{{ f.kip(r.netAmount) }}</td>
              <td class="text-sm">
                <template v-if="r.payout">
                  <span class="badge-success !text-[11px]">{{ $t('shop_payouts.paid') }} {{ f.kip(r.payout.amount) }}</span>
                  <p class="text-[11px] text-ink-muted mt-0.5">
                    {{ $t(`shop_payouts.method_${r.payout.method}`) }}<template v-if="r.payout.referenceNo"> · {{ r.payout.referenceNo }}</template>
                    · {{ f.dateTime(r.payout.paidAt) }}<template v-if="r.payout.payer"> · {{ pick(r.payout.payer.fullNameLo, r.payout.payer.fullNameEn) }}</template>
                  </p>
                  <p v-if="r.owed !== 0" class="text-[11px] font-semibold" :class="r.owed > 0 ? 'text-warning' : 'text-danger'">
                    {{ r.owed > 0 ? $t('shop_payouts.still_owed', { amount: f.kip(r.owed) }) : $t('shop_payouts.overpaid', { amount: f.kip(-r.owed) }) }}
                  </p>
                </template>
                <span v-else class="badge-warning !text-[11px]">{{ $t('shop_payouts.waiting') }}</span>
              </td>
              <td class="text-right whitespace-nowrap">
                <div class="flex items-center justify-end gap-1">
                  <IconButton v-if="r.payout?.slipUrl" icon="slip" :label="$t('shop_payouts.slip')" @click="openSlip(r.payout.slipUrl)" />
                  <IconButton v-if="canPay && !r.payout && r.netAmount > 0" icon="pay" tone="primary" :label="$t('shop_payouts.record')" @click="openPay(r)" />
                  <IconButton v-if="canPay && r.payout" icon="delete" :label="$t('shop_payouts.undo')" @click="askUndo(r)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        v-if="ledger?.total"
        :loading="loading"
        :current-page="page"
        :total-pages="totalPages"
        :total="ledger.total"
        :page-size="pageSize"
        @update:page="(p) => { page = p; load(); }"
        @update:page-size="(size) => { pageSize = size; reload(); }"
      />
    </section>

    <!-- Record a payout -->
    <AppModal :open="pay.open" :title="$t('shop_payouts.record')" :subtitle="pay.row ? `${pick(pay.row.shopNameLo, pay.row.shopNameEn)} · ${f.date(pay.row.date)}` : ''" @update:open="pay.open = $event">
      <form id="payout-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3" @submit.prevent="savePay">
        <p v-if="pay.row" class="sm:col-span-2 text-sm text-ink-muted">{{ $t('shop_payouts.net_is', { amount: f.kip(pay.row.netAmount), count: pay.row.saleCount }) }}</p>
        <FormField :label="`${$t('shop_payouts.amount')} (₭)`" required for="sp-amount">
          <input id="sp-amount" v-model="amountText" required inputmode="numeric" class="input-field tnum font-bold">
        </FormField>
        <FormField :label="$t('shop_payouts.method')" required for="sp-method">
          <AppSelect id="sp-method" v-model="pay.method" class="input-field">
            <option value="bank_transfer">{{ $t('shop_payouts.method_bank_transfer') }}</option>
            <option value="cash">{{ $t('shop_payouts.method_cash') }}</option>
          </AppSelect>
        </FormField>
        <FormField :label="$t('shop_payouts.reference')" for="sp-ref">
          <input id="sp-ref" v-model.trim="pay.referenceNo" maxlength="80" class="input-field" :placeholder="$t('shop_payouts.reference_ph')">
        </FormField>
        <FormField :label="$t('shop_payouts.slip_optional')" for="sp-slip">
          <input id="sp-slip" type="file" accept="image/jpeg,image/png,image/webp" class="input-field" @change="onSlip">
        </FormField>
        <FormField :label="$t('shop_payouts.note')" for="sp-note" class="sm:col-span-2">
          <input id="sp-note" v-model.trim="pay.note" maxlength="255" class="input-field">
        </FormField>
        <p v-if="pay.row && pay.amount !== pay.row.netAmount" class="sm:col-span-2 text-xs text-warning">{{ $t('shop_payouts.amount_differs') }}</p>
        <p v-if="pay.error" role="alert" class="sm:col-span-2 text-sm text-danger">{{ pay.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="pay.saving" @click="pay.open = false">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" form="payout-form" class="btn-primary" :disabled="pay.saving || !pay.amount">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ pay.saving ? $t('common.saving') : $t('shop_payouts.confirm_paid') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { financeRepository, type ShopPayoutLedger, type ShopPayoutLedgerRow } from '../../../infrastructure/api/FinanceRepository';
import type { Shop } from '../../../domain/models/Finance';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';
import { getErrorMessage } from '../../../utils/errors';

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const f = useFormat();
const dialog = useDialog();
const mediaUrl = useMediaUrl();
useHead({ title: () => t('shop_payouts.title') });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const vientianeDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' });
const today = vientianeDay(new Date());
const authStore = useAuthStore();
const canPay = computed(() => hasPermission(authStore.permissions, 'finance.shop_payouts'));

// ── Filters: by default every day still to pay over the last 3 months ──
const status = ref<'waiting' | 'paid' | 'all'>('waiting');
const shopId = ref(0);
const from = ref(vientianeDay(new Date(Date.now() - 90 * 86_400_000)));
const to = ref(today);
const shops = ref<Shop[]>([]);

const ledger = ref<ShopPayoutLedger | null>(null);
const loading = ref(false);
const page = ref(1);
const pageSize = ref(20);
const totalPages = computed(() => Math.max(1, Math.ceil((ledger.value?.total ?? 0) / pageSize.value)));

async function load() {
  loading.value = true;
  try {
    ledger.value = await financeRepository.getShopPayoutLedger({
      from: from.value || today, to: to.value || today, status: status.value,
      shopId: shopId.value || undefined, page: page.value, limit: pageSize.value,
    });
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
}
function reload() {
  page.value = 1;
  load();
}

// ── Record a payout ──
const pay = reactive({ open: false, saving: false, error: '', row: null as ShopPayoutLedgerRow | null, amount: 0, method: 'bank_transfer' as 'cash' | 'bank_transfer', referenceNo: '', note: '' });
const slipFile = ref<File | null>(null);
const amountText = computed({
  get: () => (pay.amount ? pay.amount.toLocaleString('en-US') : ''),
  set: (v: string) => { pay.amount = Number(v.replace(/\D/g, '')) || 0; },
});
const onSlip = (e: Event) => { slipFile.value = (e.target as HTMLInputElement).files?.[0] ?? null; };

function openSlip(url: string) {
  const href = mediaUrl(url);
  if (href) window.open(href, '_blank', 'noopener');
}

function openPay(r: ShopPayoutLedgerRow) {
  Object.assign(pay, { open: true, saving: false, error: '', row: r, amount: r.owed > 0 ? r.owed : r.netAmount, method: 'bank_transfer', referenceNo: '', note: '' });
  slipFile.value = null;
}

async function savePay() {
  if (!pay.row) return;
  pay.saving = true;
  pay.error = '';
  try {
    const payout = await financeRepository.createShopPayout({
      shopId: pay.row.shopId, date: pay.row.date, amount: pay.amount, method: pay.method,
      referenceNo: pay.referenceNo || null, note: pay.note || null,
    });
    if (slipFile.value) await financeRepository.uploadShopPayoutSlip(payout.payoutId, slipFile.value);
    pay.open = false;
    await load();
  } catch (err) {
    pay.error = getErrorMessage(err);
  } finally {
    pay.saving = false;
  }
}

function askUndo(r: ShopPayoutLedgerRow) {
  if (!r.payout) return;
  const payoutId = r.payout.payoutId;
  dialog.confirm({
    message: t('shop_payouts.undo_confirm', { shop: pick(r.shopNameLo, r.shopNameEn), amount: f.kip(r.payout.amount) }),
    confirmLabel: t('shop_payouts.undo'),
    tone: 'danger',
    onConfirm: async () => {
      await financeRepository.deleteShopPayout(payoutId);
      await load();
    },
  });
}

onMounted(async () => {
  try {
    shops.value = (await financeRepository.getShops({ limit: 200 })).shops ?? [];
  } catch {
    shops.value = [];
  }
  await load();
});
</script>
