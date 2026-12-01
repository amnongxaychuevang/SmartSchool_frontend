<template>
  <div class="flex flex-col gap-5">
    <!-- Day + totals -->
    <div class="flex flex-wrap items-end gap-3">
      <FormField :label="$t('shop_payouts.date')" for="sp-date">
        <input id="sp-date" v-model="date" type="date" :max="today" class="input-field" @change="load">
      </FormField>
      <button v-if="date !== today" type="button" class="btn-secondary text-xs" @click="date = today; load()">{{ $t('shop_payouts.today') }}</button>
      <p class="text-sm text-ink-muted flex-1 min-w-[16rem]">{{ $t('shop_payouts.hint') }}</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <StatCard :title="$t('shop_payouts.day_sales')" :value="f.kip(day?.totals.netAmount ?? 0)" color-class="bg-primary" />
      <StatCard :title="$t('shop_payouts.day_paid')" :value="f.kip(day?.totals.paid ?? 0)" color-class="bg-success" />
      <StatCard :title="$t('shop_payouts.day_owed')" :value="f.kip(day?.totals.owed ?? 0)" color-class="bg-warning" />
    </div>

    <!-- Earlier days not paid yet -->
    <!-- Earlier days not paid yet: one line per shop -->
    <section v-if="olderByShop.length" class="panel overflow-hidden border-warning-line">
      <div class="px-4 py-3 bg-warning-soft/60 border-b border-warning-line flex flex-wrap items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-warning shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
        <p class="text-sm font-semibold text-warning">{{ $t('shop_payouts.older_title') }}</p>
        <span class="ml-auto text-sm font-bold tnum text-warning">{{ f.kip(olderOwedTotal) }}</span>
      </div>
      <ul class="divide-y divide-line">
        <li v-for="g in olderByShop" :key="g.shopId" class="px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span class="text-sm font-semibold min-w-[12rem]">{{ pick(g.shopNameLo, g.shopNameEn) }}</span>
          <span class="text-xs text-ink-muted">{{ $t('shop_payouts.days_waiting', { count: g.days.length, from: f.date(g.days[0]!.date), to: f.date(g.days[g.days.length - 1]!.date) }) }}</span>
          <span class="ml-auto text-sm font-bold tnum">{{ f.kip(g.owed) }}</span>
          <button type="button" class="btn-secondary text-xs px-2.5 py-1" @click="date = g.days[0]!.date; load()">{{ $t('shop_payouts.go_oldest') }}</button>
        </li>
      </ul>
    </section>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !day" />
      <div v-else-if="day" class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('shop_payouts.shop') }}</th>
              <th class="text-right">{{ $t('shop_payouts.sales') }}</th>
              <th class="text-right">{{ $t('shop_payouts.net') }}</th>
              <th>{{ $t('shop_payouts.status') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in day.shops" :key="r.shopId" :class="r.netAmount || r.payout ? '' : 'opacity-55'">
              <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
              <td>
                <p class="text-sm font-semibold">{{ pick(r.shopNameLo, r.shopNameEn) }}</p>
                <p v-if="r.seller" class="text-[11px] text-ink-muted">{{ pick(r.seller.fullNameLo, r.seller.fullNameEn) }}<template v-if="r.seller.phoneNumber"> · {{ r.seller.phoneNumber }}</template></p>
              </td>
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
                    · {{ f.time(r.payout.paidAt) }}<template v-if="r.payout.payer"> · {{ pick(r.payout.payer.fullNameLo, r.payout.payer.fullNameEn) }}</template>
                  </p>
                  <p v-if="r.owed !== 0" class="text-[11px] font-semibold" :class="r.owed > 0 ? 'text-warning' : 'text-danger'">
                    {{ r.owed > 0 ? $t('shop_payouts.still_owed', { amount: f.kip(r.owed) }) : $t('shop_payouts.overpaid', { amount: f.kip(-r.owed) }) }}
                  </p>
                </template>
                <span v-else-if="r.netAmount > 0" class="badge-warning !text-[11px]">{{ $t('shop_payouts.waiting') }}</span>
                <span v-else class="text-xs text-ink-subtle">{{ $t('shop_payouts.no_sales') }}</span>
              </td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <a v-if="r.payout?.slipUrl" :href="mediaUrl(r.payout.slipUrl) ?? '#'" target="_blank" rel="noopener" class="btn-secondary text-xs px-2.5 py-1">{{ $t('shop_payouts.slip') }}</a>
                  <button v-if="canPay && !r.payout && r.netAmount > 0" type="button" class="btn-primary text-xs px-3 py-1.5" @click="openPay(r)">{{ $t('shop_payouts.record') }}</button>
                  <IconButton v-if="canPay && r.payout" icon="delete" :label="$t('shop_payouts.undo')" @click="askUndo(r)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Record a payout -->
    <AppModal :open="pay.open" :title="$t('shop_payouts.record')" :subtitle="pay.row ? `${pick(pay.row.shopNameLo, pay.row.shopNameEn)} · ${f.date(date)}` : ''" @update:open="pay.open = $event">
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
import { financeRepository, type ShopPayoutDay, type ShopPayoutDayRow, type ShopPayoutOutstanding } from '../../../infrastructure/api/FinanceRepository';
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
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' });
const authStore = useAuthStore();
const canPay = computed(() => hasPermission(authStore.permissions, 'finance.shop_payouts'));

const date = ref(today);
const day = ref<ShopPayoutDay | null>(null);
const outstanding = ref<ShopPayoutOutstanding | null>(null);
const loading = ref(false);

// Unpaid days other than the one shown, oldest first.
const olderOwed = computed(() => (outstanding.value?.shops ?? [])
  .flatMap((s) => s.days.filter((d) => d.owed > 0 && d.date !== date.value).map((d) => ({ ...d, shopId: s.shopId, shopNameLo: s.shopNameLo, shopNameEn: s.shopNameEn })))
  .sort((a, b) => a.date.localeCompare(b.date)));
const olderOwedTotal = computed(() => olderOwed.value.reduce((s, d) => s + d.owed, 0));
// The same days grouped per shop (oldest first), for a short summary.
const olderByShop = computed(() => {
  const groups = new Map<number, { shopId: number; shopNameLo: string; shopNameEn: string; owed: number; days: { date: string; owed: number }[] }>();
  for (const d of olderOwed.value) {
    const g = groups.get(d.shopId) ?? { shopId: d.shopId, shopNameLo: d.shopNameLo, shopNameEn: d.shopNameEn, owed: 0, days: [] };
    g.days.push({ date: d.date, owed: d.owed });
    g.owed += d.owed;
    groups.set(d.shopId, g);
  }
  return [...groups.values()].sort((a, b) => b.owed - a.owed);
});

async function load() {
  loading.value = true;
  try {
    [day.value, outstanding.value] = await Promise.all([financeRepository.getShopPayoutDay(date.value), financeRepository.getShopPayoutOutstanding()]);
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
}

// ── Record a payout ──
const pay = reactive({ open: false, saving: false, error: '', row: null as ShopPayoutDayRow | null, amount: 0, method: 'bank_transfer' as 'cash' | 'bank_transfer', referenceNo: '', note: '' });
const slipFile = ref<File | null>(null);
const amountText = computed({
  get: () => (pay.amount ? pay.amount.toLocaleString('en-US') : ''),
  set: (v: string) => { pay.amount = Number(v.replace(/\D/g, '')) || 0; },
});
const onSlip = (e: Event) => { slipFile.value = (e.target as HTMLInputElement).files?.[0] ?? null; };

function openPay(r: ShopPayoutDayRow) {
  Object.assign(pay, { open: true, saving: false, error: '', row: r, amount: r.owed > 0 ? r.owed : r.netAmount, method: 'bank_transfer', referenceNo: '', note: '' });
  slipFile.value = null;
}

async function savePay() {
  if (!pay.row) return;
  pay.saving = true;
  pay.error = '';
  try {
    const payout = await financeRepository.createShopPayout({
      shopId: pay.row.shopId, date: date.value, amount: pay.amount, method: pay.method,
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

function askUndo(r: ShopPayoutDayRow) {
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

onMounted(load);
</script>
