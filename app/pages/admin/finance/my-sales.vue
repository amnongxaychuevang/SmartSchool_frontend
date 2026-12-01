<template>
  <div class="flex flex-col gap-5">
    <!-- Shop (fixed for a seller) + month -->
    <div class="flex flex-wrap items-end gap-3">
      <div v-if="lockedShopId" class="flex flex-col gap-1">
        <span class="text-xs font-semibold text-ink-muted">{{ $t('pos.your_shop') }}</span>
        <p class="input-field flex items-center gap-2 font-semibold bg-surface-2 min-w-[14rem]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          {{ shopLabel(shops.find((s) => s.shopId === lockedShopId)) }}
        </p>
      </div>
      <FormField v-else :label="$t('pos.select_shop')" for="ms-shop" class="min-w-[16rem]">
        <AppSelect id="ms-shop" v-model.number="shopId" class="input-field" @change="load">
          <option :value="0" disabled>{{ $t('pos.choose_shop') }}</option>
          <option v-for="s in shops" :key="s.shopId" :value="s.shopId">{{ shopLabel(s) }}</option>
        </AppSelect>
      </FormField>
      <FormField :label="$t('my_sales.month')" for="ms-month">
        <input id="ms-month" v-model="month" type="month" :max="thisMonth" class="input-field" @change="load">
      </FormField>
      <p class="text-sm text-ink-muted flex-1 min-w-[16rem]">{{ $t('my_sales.hint') }}</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <StatCard :title="$t('my_sales.sales')" :value="f.kip(statement?.totals.netAmount ?? 0)" color-class="bg-primary" />
      <StatCard :title="$t('my_sales.received')" :value="f.kip(statement?.totals.paid ?? 0)" color-class="bg-success" />
      <StatCard :title="$t('my_sales.waiting')" :value="f.kip(statement?.totals.owed ?? 0)" color-class="bg-warning" />
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !statement" />
      <EmptyState v-else-if="!shopId" :title="$t('pos.choose_shop')" size="sm" />
      <EmptyState v-else-if="!statement?.days.length" :title="$t('my_sales.empty')" size="sm" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th>{{ $t('my_sales.date') }}</th>
              <th class="text-right">{{ $t('shop_payouts.sales') }}</th>
              <th class="text-right">{{ $t('shop_payouts.net') }}</th>
              <th>{{ $t('my_sales.payment') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in statement.days" :key="d.date">
              <td class="text-sm tnum whitespace-nowrap">{{ f.date(d.date) }}</td>
              <td class="text-right tnum text-sm">
                {{ d.saleCount }}
                <span v-if="d.refundedCount" class="block text-[11px] text-ink-subtle">{{ $t('shop_payouts.refunded', { count: d.refundedCount }) }}</span>
              </td>
              <td class="text-right tnum text-sm font-bold">{{ f.kip(d.netAmount) }}</td>
              <td class="text-sm">
                <template v-if="d.payout">
                  <span class="badge-success !text-[11px]">{{ $t('my_sales.received_amount', { amount: f.kip(d.payout.amount) }) }}</span>
                  <p class="text-[11px] text-ink-muted mt-0.5">
                    {{ $t(`shop_payouts.method_${d.payout.method}`) }}<template v-if="d.payout.referenceNo"> · {{ d.payout.referenceNo }}</template> · {{ f.dateTime(d.payout.paidAt) }}
                    <a v-if="d.payout.slipUrl" :href="mediaUrl(d.payout.slipUrl) ?? '#'" target="_blank" rel="noopener" class="ml-1 font-semibold text-primary hover:underline">{{ $t('shop_payouts.slip') }}</a>
                  </p>
                  <p v-if="d.owed > 0" class="text-[11px] font-semibold text-warning">{{ $t('shop_payouts.still_owed', { amount: f.kip(d.owed) }) }}</p>
                </template>
                <span v-else-if="d.netAmount > 0" class="badge-warning !text-[11px]">{{ $t('my_sales.not_yet') }}</span>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { financeRepository, type PosShop, type ShopStatement } from '../../../infrastructure/api/FinanceRepository';
import { getErrorMessage } from '../../../utils/errors';

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const f = useFormat();
const dialog = useDialog();
const mediaUrl = useMediaUrl();
useHead({ title: () => t('my_sales.title') });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const shopLabel = (s: PosShop | null | undefined) => (s ? pick(s.shopNameLo, s.shopNameEn) : '');

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' });
const thisMonth = today.slice(0, 7);
const month = ref(thisMonth);
const shops = ref<PosShop[]>([]);
const shopId = ref(0);
const lockedShopId = ref<number | null>(null);
const statement = ref<ShopStatement | null>(null);
const loading = ref(false);

/** The month's first and last day (today for the current month). */
function monthRange(m: string) {
  const [y, mo] = m.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const to = `${m}-${String(last).padStart(2, '0')}`;
  return { from: `${m}-01`, to: to > today ? today : to };
}

async function load() {
  if (!shopId.value || !month.value) return;
  loading.value = true;
  try {
    statement.value = await financeRepository.getShopStatement({ ...monthRange(month.value), shopId: lockedShopId.value ? undefined : shopId.value });
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const ctx = await financeRepository.getPosContext();
    shops.value = ctx.shops;
    lockedShopId.value = ctx.lockedShopId;
  } catch {
    // Staff without the point-of-sale permission: every active shop.
    const res = await financeRepository.getShops({ limit: 200 });
    shops.value = (res.shops || []).filter((s) => s.isActive).map((s) => ({ shopId: s.shopId, shopNameEn: s.shopNameEn, shopNameLo: s.shopNameLo, locationEn: s.locationEn, locationLo: s.locationLo }));
  }
  const first = shops.value[0];
  if (first) shopId.value = lockedShopId.value ?? first.shopId;
  await load();
});
</script>
