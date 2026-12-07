<template>
  <div class="flex flex-col gap-5">
    <!-- Search, shop (fixed for a seller) + dates -->
    <div class="flex flex-wrap items-end gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('my_sales.search')" @input="onSearch" @clear="reload" />
      <div v-if="lockedShopId" class="flex flex-col gap-1">
        <p class="input-field flex items-center gap-2 font-semibold bg-surface-2 min-w-[14rem]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          {{ shopLabel(shops.find((s) => s.shopId === lockedShopId)) }}
        </p>
      </div>
      <AppSelect v-else id="ms-shop" v-model.number="shopId" class="input-field w-full sm:w-60" :aria-label="$t('pos.select_shop')" @change="reload">
        <option :value="0">{{ $t('shop_payouts.all_shops') }}</option>
        <option v-for="s in shops" :key="s.shopId" :value="s.shopId">{{ shopLabel(s) }}</option>
      </AppSelect>
      <DateRangeFilter v-model:from="from" v-model:to="to" :max="today" @change="reload" />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <StatCard :title="$t('my_sales.sales')" :value="f.kip(statement?.totals.netAmount ?? 0)" color-class="bg-primary" />
      <StatCard :title="$t('my_sales.received')" :value="f.kip(statement?.totals.paid ?? 0)" color-class="bg-success" />
      <StatCard :title="$t('my_sales.waiting')" :value="f.kip(statement?.totals.owed ?? 0)" color-class="bg-warning" />
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !statement" />
      <EmptyState v-else-if="!statement?.days.length" :title="statement?.total === 0 && search.trim() ? $t('common.no_results') : $t('my_sales.empty')" size="sm" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('my_sales.date') }}</th>
              <th v-if="allShops">{{ $t('shop_payouts.shop') }}</th>
              <th class="text-right">{{ $t('shop_payouts.sales') }}</th>
              <th class="text-right">{{ $t('shop_payouts.net') }}</th>
              <th>{{ $t('my_sales.status') }}</th>
              <th class="text-right">{{ $t('my_sales.received_col') }}</th>
              <th class="text-right">{{ $t('my_sales.owed_col') }}</th>
              <th>{{ $t('shop_payouts.method') }}</th>
              <th>{{ $t('shop_payouts.reference') }}</th>
              <th>{{ $t('my_sales.paid_at') }}</th>
              <th>{{ $t('shop_payouts.slip') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(d, i) in statement.days" :key="`${d.date}-${d.shopId}`">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td class="text-sm tnum whitespace-nowrap">{{ f.date(d.date) }}</td>
              <td v-if="allShops" class="text-sm font-semibold whitespace-nowrap">{{ pick(d.shopNameLo, d.shopNameEn) || `#${d.shopId}` }}</td>
              <td class="text-right tnum text-sm">
                {{ d.saleCount }}
                <span v-if="d.refundedCount" class="block text-[11px] text-ink-subtle">{{ $t('shop_payouts.refunded', { count: d.refundedCount }) }}</span>
              </td>
              <td class="text-right tnum text-sm font-bold">{{ f.kip(d.netAmount) }}</td>
              <td class="text-sm whitespace-nowrap">
                <span v-if="d.payout && d.owed > 0" class="badge-warning !text-[11px]">{{ $t('my_sales.partial_status') }}</span>
                <span v-else-if="d.payout" class="badge-success !text-[11px]">{{ $t('my_sales.received_status') }}</span>
                <span v-else-if="d.netAmount > 0" class="badge-warning !text-[11px]">{{ $t('my_sales.not_yet') }}</span>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
              <td class="text-right tnum text-sm font-semibold text-success">{{ d.payout ? f.kip(d.payout.amount) : '—' }}</td>
              <td class="text-right tnum text-sm" :class="d.owed > 0 ? 'font-semibold text-warning' : 'text-ink-subtle'">{{ d.owed > 0 ? f.kip(d.owed) : '—' }}</td>
              <td class="text-sm whitespace-nowrap">{{ d.payout ? $t(`shop_payouts.method_${d.payout.method}`) : '—' }}</td>
              <td class="text-sm tnum">{{ (d.payout && d.payout.referenceNo) || '—' }}</td>
              <td class="text-sm tnum whitespace-nowrap">{{ d.payout ? f.dateTime(d.payout.paidAt) : '—' }}</td>
              <td class="text-sm">
                <a v-if="d.payout && d.payout.slipUrl" :href="mediaUrl(d.payout.slipUrl) || '#'" target="_blank" rel="noopener" class="font-semibold text-primary hover:underline">{{ $t('shop_payouts.slip_open') }}</a>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        v-if="statement?.total"
        :loading="loading"
        :current-page="page"
        :total-pages="totalPages"
        :total="statement.total"
        :page-size="pageSize"
        @update:page="(p) => { page = p; load(); }"
        @update:page-size="(size) => { pageSize = size; reload(); }"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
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
// Default: this month so far (the 1st to today); narrow it to a single day if needed.
const from = ref(`${today.slice(0, 7)}-01`);
const to = ref(today);
const shops = ref<PosShop[]>([]);
const shopId = ref(0);
const lockedShopId = ref<number | null>(null);
const statement = ref<ShopStatement | null>(null);
const loading = ref(false);
/** 0 = every shop (staff only; a seller is locked to their shop). */
const allShops = computed(() => !lockedShopId.value && !shopId.value);

// Search, pages and totals all come from the server (the range can span many shops and days).
const search = ref('');
const page = ref(1);
const pageSize = ref(15);
const totalPages = computed(() => Math.max(1, Math.ceil((statement.value?.total ?? 0) / pageSize.value)));

let searchTimer: ReturnType<typeof setTimeout> | undefined;
function onSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(reload, 300);
}
onBeforeUnmount(() => clearTimeout(searchTimer));

/** A new filter: back to the first page. */
function reload() {
  clearTimeout(searchTimer);
  page.value = 1;
  load();
}

async function load() {
  if (!from.value || !to.value) return;
  loading.value = true;
  try {
    statement.value = await financeRepository.getShopStatement({
      from: from.value,
      to: to.value,
      shopId: lockedShopId.value ? undefined : shopId.value || undefined,
      search: search.value.trim() || undefined,
      page: page.value,
      limit: pageSize.value,
    });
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
  shopId.value = lockedShopId.value ?? 0;
  await load();
});
</script>
