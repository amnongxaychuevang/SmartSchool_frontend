<template>
  <div class="flex flex-col gap-6">
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:items-start">
      <!-- Left: scan + student info -->
      <div class="lg:col-span-2 flex flex-col gap-5">
        <!-- Shop selector & Mode -->
        <section class="panel p-5">
          <div class="grid grid-cols-1 gap-4 items-end" :class="products.length ? 'md:grid-cols-3' : 'md:grid-cols-1'">
            <!-- Find a product by name -->
            <SearchInput v-if="products.length" id="pos-search" v-model="productSearch" :placeholder="$t('pos.search_products')" />

            <div v-if="lockedShop" class="flex flex-col gap-1">
              <p class="input-field flex items-center gap-2 font-semibold bg-surface-2">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                {{ shopLabel(lockedShop) }}
              </p>
            </div>
            <p v-else-if="contextLoaded && lockedShopId && !lockedShop" role="alert" class="text-sm text-danger">{{ $t('pos.your_shop_inactive') }}</p>
            <AppSelect v-else id="pos-shop" v-model.number="shopId" :aria-label="$t('pos.select_shop')" @change="onShopChange">
              <option :value="0" disabled>{{ $t('pos.choose_shop') }}</option>
              <option v-for="s in shops" :key="s.shopId" :value="s.shopId">
                {{ locale === 'lo' ? s.shopNameLo : s.shopNameEn }}
                <template v-if="s.locationLo || s.locationEn"> — {{ locale === 'lo' ? (s.locationLo || s.locationEn) : (s.locationEn || s.locationLo) }}</template>
              </option>
            </AppSelect>

            <!-- Product category, next to the shop -->
            <AppSelect v-if="products.length" id="pos-category" v-model="productCategory" :aria-label="$t('shop_products.category')" @change="focusUid">
              <option v-for="tab in productCategories" :key="tab.id" :value="tab.id">{{ tab.id === 'all' ? $t('shop_products.all_categories') : tab.label }}</option>
            </AppSelect>
          </div>
        </section>

        <!-- The shop's products: tap to add to the cart, then the student taps their card -->
        <section v-if="products.length" class="panel p-4 flex flex-col gap-3">
          <p v-if="!shownProducts.length" class="text-sm text-ink-subtle text-center py-6">{{ $t('common.empty') }}</p>
          <!-- auto-rows-max: rows keep the tiles' full height inside the scrolling area -->
          <div v-else class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 auto-rows-max gap-3 max-h-[calc(100vh-17rem)] min-h-[20rem] overflow-y-auto pr-1">
            <button
              v-for="p in shownProducts"
              :key="p.productId"
              type="button"
              class="group relative aspect-[4/3] rounded-xl overflow-hidden border bg-surface-2 text-left shadow-sm hover:shadow-md active:scale-[0.97] transition-all"
              :class="cartQty(p.productId) ? 'border-primary ring-2 ring-primary/50' : 'border-line hover:border-primary/60'"
              @click="addToCart(p)"
            >
              <img v-if="p.photoUrl" :src="mediaUrl(p.photoUrl) ?? ''" :alt="productName(p)" loading="lazy" class="absolute inset-0 w-full h-full max-w-none object-cover transition-transform duration-300 group-hover:scale-105">
              <span v-else class="absolute inset-0 flex items-center justify-center text-3xl font-black text-ink-subtle">{{ productName(p).charAt(0) }}</span>
              <!-- Name and price on a dark fade, readable on any photo -->
              <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-2.5 pt-8 pb-2 text-white">
                <p class="text-xs font-semibold leading-tight line-clamp-2">{{ productName(p) }}</p>
                <p class="text-sm font-extrabold tnum mt-0.5">{{ f.kip(p.price) }}</p>
              </div>
              <span v-if="cartQty(p.productId)" class="absolute top-2 right-2 min-w-7 h-7 px-2 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center tnum shadow">{{ cartQty(p.productId) }}</span>
            </button>
          </div>
        </section>


        <!-- Student info + Amount presets & charge -->
        <section v-if="student" class="panel p-5 flex flex-col gap-4 border-primary/40">
          <div class="flex items-center gap-4">
            <PersonAvatar :name="studentDisplayName" :photo-url="student.photoUrl" size="lg" />
            <div class="flex-1 min-w-0">
              <p class="text-lg font-bold truncate text-ink">{{ studentDisplayName }}</p>
              <p class="text-sm text-ink-muted tnum">{{ student.studentCode }}</p>
              <p v-if="student.class" class="text-sm text-primary font-medium">
                {{ locale === 'lo' ? (student.class.classNameLo || student.class.classNameEn) : (student.class.classNameEn || student.class.classNameLo) }}
              </p>
            </div>
            <div class="text-right">
              <p class="text-xs font-semibold text-ink-subtle uppercase">{{ $t('pos.balance') }}</p>
              <template v-if="wallet">
                <p class="text-2xl font-bold tnum" :class="wallet.status === 'frozen' ? 'text-danger' : 'text-success'">
                  {{ f.kip(wallet.balance) }}
                </p>
                <p v-if="wallet.status === 'frozen'" class="text-xs text-danger font-semibold">{{ $t('pos.frozen') }}</p>
              </template>
              <p v-else class="text-sm text-danger font-semibold">{{ $t('pos.no_wallet') }}</p>
            </div>
          </div>

          <div v-if="wallet && wallet.status !== 'frozen' && cart.length" class="flex gap-3 pt-4 border-t border-line">
            <button type="button" class="btn-secondary flex-1 py-3 text-sm font-semibold" @click="resetStudent">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              {{ $t('common.cancel') }}
            </button>
            <button type="button" class="btn-primary flex-2 py-3 text-base font-bold" :disabled="processing" @click="handlePurchase">
              {{ processing ? $t('pos.processing') : `${$t('pos.pay')} (${f.kip(cartTotal)})` }}
            </button>
          </div>
          <div v-else-if="wallet && wallet.status !== 'frozen'" class="flex flex-col gap-4 pt-4 border-t border-line">
            <!-- Preset Amount Buttons -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{{ $t('pos.quick_presets') }}</span>
                <button
                  v-if="amount"
                  type="button"
                  class="text-xs text-danger hover:underline font-medium"
                  @click="clearAmount"
                >
                  {{ $t('pos.clear_amount') }}
                </button>
              </div>
              <div class="grid grid-cols-4 sm:grid-cols-8 gap-2">
                <button
                  v-for="preset in PRESET_AMOUNTS"
                  :key="preset"
                  type="button"
                  class="py-2 px-1 text-center rounded border text-xs font-bold transition-all active:scale-95 tnum"
                  :class="amount === preset ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-ink border-line hover:border-primary/50'"
                  @click="setPreset(preset)"
                >
                  {{ preset >= 1000 ? (preset / 1000) + 'k' : preset }}
                </button>
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-semibold text-ink">{{ $t('pos.amount') }}</label>
              <div class="relative">
                <input
                  ref="amountInput"
                  v-model.number="amount"
                  type="number"
                  min="1000"
                  step="1000"
                  class="input-field text-2xl font-bold tnum text-center py-3 border-primary/50"
                  :placeholder="$t('pos.enter_amount')"
                  @keydown.enter.prevent="handlePurchase"
                >
              </div>
            </div>

            <div class="flex gap-3">
              <button
                type="button"
                class="btn-secondary flex-1 py-3 text-sm font-semibold"
                @click="resetStudent"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                {{ $t('common.cancel') }}
              </button>
              <button
                type="button"
                class="btn-primary flex-2 py-3 text-base font-bold flex items-center justify-center gap-2"
                :disabled="!amount || amount <= 0 || processing"
                @click="handlePurchase"
              >
                <svg v-if="processing" class="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>{{ processing ? $t('pos.processing') : $t('pos.pay') + (amount ? ' (' + f.kip(amount) + ')' : '') }}</span>
              </button>
            </div>
          </div>
        </section>

      </div>

      <!-- Right: cart, session history & quick refund. On wide screens it stays on screen
           (sticky, one viewport tall) and only the sales list scrolls. -->
      <div class="flex flex-col gap-4 lg:sticky lg:top-4 lg:h-[calc(100vh-8rem)] lg:min-h-[32rem]">
        <!-- Card field: once something is in the cart (or always, for a shop without products) -->
        <section v-if="!products.length || cart.length || student" class="panel p-5 shrink-0">
          <div class="flex items-center justify-between mb-2">
            <label class="text-sm font-semibold text-ink flex items-center gap-2">
              <span>{{ $t('pos.card_uid') }}</span>
              <span class="w-2 h-2 rounded-full bg-success" />
            </label>
            <span class="text-xs text-primary font-medium">{{ $t('pos.ready_to_scan') }}</span>
          </div>

          <div class="flex gap-3">
            <input
              ref="uidInput"
              v-model.trim="cardUid"
              type="text"
              class="input-field flex-1"
              :placeholder="$t('pos.scan_placeholder')"
              :disabled="!shopId"
              autofocus
              autocomplete="off"
              @keydown.enter.prevent="lookupCard"
              @keydown="onUidKey"
            >
            <button
              type="button"
              class="btn-primary shrink-0"
              :disabled="!shopId || !cardUid || lookingUp"
              @click="lookupCard"
            >
              <svg v-if="lookingUp" class="animate-spin h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" />
              </svg>
              <span>{{ $t('pos.lookup') }}</span>
            </button>
          </div>
          <p v-if="lookupError" class="mt-2 text-sm text-danger font-medium">{{ lookupError }}</p>
        </section>


        <section v-if="products.length" class="panel p-5 flex flex-col gap-3 shrink-0" :class="cart.length ? 'border-primary/50' : ''">
          <p v-if="!cart.length" class="text-sm text-ink-subtle">{{ $t('pos.cart_empty') }}</p>
          <ul v-else class="flex flex-col divide-y divide-line max-h-[30vh] overflow-y-auto pr-1">
            <li v-for="line in cart" :key="line.product.productId" class="flex items-center gap-2 py-2">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold truncate">{{ productName(line.product) }}</p>
                <p class="text-xs text-ink-muted tnum">{{ f.kip(line.product.price) }}</p>
              </div>
              <div class="flex items-center gap-1">
                <button type="button" class="w-7 h-7 rounded border border-line hover:bg-surface-2 font-bold" :aria-label="$t('pos.less')" @click="changeQty(line.product.productId, -1)">−</button>
                <span class="w-6 text-center text-sm font-bold tnum">{{ line.quantity }}</span>
                <button type="button" class="w-7 h-7 rounded border border-line hover:bg-surface-2 font-bold" :aria-label="$t('pos.more')" @click="changeQty(line.product.productId, 1)">+</button>
              </div>
              <span class="w-20 text-right text-sm font-bold tnum">{{ f.kip(line.product.price * line.quantity) }}</span>
            </li>
          </ul>
          <div v-if="cart.length" class="flex items-center justify-between pt-2 border-t border-line">
            <span class="text-sm font-semibold">{{ $t('pos.total') }}</span>
            <span class="text-2xl font-extrabold tnum text-primary">{{ f.kip(cartTotal) }}</span>
          </div>
          <p v-if="cart.length" class="text-xs font-semibold text-primary">{{ $t('pos.tap_to_pay') }}</p>
        </section>

        <!-- Today's sales: the total stays in the header; only the list scrolls. -->
        <section class="panel flex flex-col min-h-[14rem] lg:flex-1 lg:min-h-0 overflow-hidden">
          <div class="px-5 pt-4 pb-3 border-b border-line bg-gradient-to-br from-primary/10 via-transparent to-transparent shrink-0">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{{ $t('pos.session_total') }}</h3>
            <div class="flex items-baseline justify-between gap-2 mt-0.5">
              <p class="text-2xl font-extrabold tnum text-primary">{{ f.kip(todayTotals.netAmount) }}</p>
              <span class="text-xs text-ink-muted tnum whitespace-nowrap">{{ todayTotals.saleCount }} {{ $t('pos.transactions') }}</span>
            </div>
          </div>
          <EmptyState v-if="!history.length" :title="$t('pos.no_transactions')" size="sm" />
          <template v-else>
            <ul class="flex-1 min-h-0 max-h-[60vh] lg:max-h-none overflow-y-auto divide-y divide-line px-5" @scroll.passive="onHistoryScroll">
              <li v-for="(h, i) in history" :key="h.transactionId || 'row-' + i" class="py-2">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-sm font-semibold truncate min-w-0">{{ h.studentName }}</p>
                  <span class="text-sm font-bold tnum whitespace-nowrap" :class="h.refunded ? 'text-ink-subtle line-through' : (h.ok ? 'text-success' : 'text-danger')">
                    {{ h.ok ? '-' + f.kip(h.amount) : $t('pos.failed') }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2 mt-0.5">
                  <p class="text-[11px] text-ink-muted truncate min-w-0" :title="h.items || undefined">
                    <span class="tnum">{{ h.time }}</span><template v-if="h.items"> · {{ h.items }}</template>
                  </p>
                  <span v-if="h.refunded" class="text-[10px] font-bold text-warning uppercase tracking-wide whitespace-nowrap">{{ $t('wallets_admin.refunded') }}</span>
                  <button
                    v-else-if="h.ok && h.transactionId && canUndo(h)"
                    type="button"
                    class="text-[11px] text-danger hover:underline font-semibold whitespace-nowrap"
                    @click="openRefundModal(h)"
                  >
                    {{ $t('pos.undo') }}
                  </button>
                </div>
              </li>
              <!-- Next page: loads by itself near the end of the list; the button is the fallback. -->
              <li v-if="historyCursor" class="py-2 text-center">
                <button type="button" class="text-xs font-semibold text-primary hover:underline disabled:opacity-60" :disabled="loadingMore" @click="loadToday(true)">
                  {{ loadingMore ? $t('common.loading') : $t('pos.load_more') }}
                </button>
              </li>
            </ul>
          </template>
        </section>
      </div>
    </div>

    <!-- Payment result: a dialog in the same style as the app's alerts.
         Paid: closes by itself after a moment. Failed: stays until closed or the next card.
         Focus stays on the card field, so the next tap works with the dialog open. -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-opacity duration-150 ease-out"
        enter-from-class="opacity-0"
        leave-active-class="transition-opacity duration-200 ease-in"
        leave-to-class="opacity-0"
      >
        <div v-if="lastResult" class="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-ink/40" @click="closeResult" />
          <div
            :role="lastResult.ok ? 'status' : 'alertdialog'"
            aria-live="assertive"
            class="result-card relative w-full max-w-sm panel-float overflow-hidden px-6 pt-7 pb-5 flex flex-col items-center text-center"
          >
            <!-- Icon -->
            <span class="relative flex h-16 w-16 items-center justify-center mb-4">
              <span class="result-ring absolute inset-0 rounded-full" :class="lastResult.ok ? 'bg-success/25' : 'bg-danger/25'" />
              <span class="relative flex h-16 w-16 items-center justify-center rounded-full" :class="lastResult.ok ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'">
                <svg class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path v-if="lastResult.ok" class="result-draw" d="M5 12.5l4.5 4.5L19 7.5" />
                  <path v-else class="result-draw" d="M7 7l10 10M17 7L7 17" />
                </svg>
              </span>
            </span>

            <h2 class="text-lg font-bold leading-snug" :class="lastResult.ok ? 'text-ink' : 'text-danger'">
              {{ lastResult.ok ? $t('pos.paid_title') : $t('pos.failed') }}
            </h2>

            <!-- Paid -->
            <template v-if="lastResult.ok">
              <div v-if="lastResult.studentName" class="mt-1.5 flex items-center justify-center gap-2 min-w-0 max-w-full">
                <PersonAvatar :name="lastResult.studentName" :photo-url="lastResult.photoUrl" size="xs" />
                <span class="truncate text-sm text-ink-muted">{{ lastResult.studentName }}</span>
              </div>

              <p class="mt-4 text-4xl font-extrabold tnum text-ink">{{ f.kip(lastResult.amount) }}</p>
              <p v-if="lastResult.items && lastResult.items.length" class="mt-1 text-xs text-ink-subtle line-clamp-2">
                {{ lastResult.items.map((i) => `${i.name} ×${i.quantity}`).join(' · ') }}
              </p>

              <div class="mt-5 w-full flex items-center justify-between rounded-lg border border-line bg-surface-2 px-4 py-2.5">
                <span class="text-sm text-ink-muted">{{ $t('pos.balance_left') }}</span>
                <span class="text-base font-bold tnum text-success">{{ f.kip(lastResult.balanceAfter) }}</span>
              </div>
            </template>

            <!-- Failed -->
            <p v-else class="mt-1.5 text-sm text-ink-muted leading-relaxed">{{ lastResult.error }}</p>

            <button type="button" class="mt-5 w-full" :class="lastResult.ok ? 'btn-primary' : 'btn-secondary'" @click="closeResult">
              {{ $t('dialog.ok') }}
            </button>

            <!-- Time left before a "paid" dialog closes -->
            <span
              v-if="lastResult.ok"
              class="result-timer absolute bottom-0 left-0 h-1 w-full origin-left bg-success"
              :style="{ animationDuration: `${SUCCESS_POPUP_MS}ms` }"
            />
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Confirm Undo / Refund Modal -->
    <ConfirmDialog
      :open="refundModal.open"
      :title="$t('pos.undo')"
      :message="refundModal.entry ? $t('pos.undo_confirm', { amount: f.kip(refundModal.entry.amount), name: refundModal.entry.studentName }) : ''"
      :confirm-label="$t('pos.undo')"
      :busy="refundModal.busy"
      :error="refundModal.error"
      @update:open="refundModal.open = $event"
      @confirm="handleRefundConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { financeRepository, type PosCard, type PosShop, type ShopCategory, type ShopProduct } from '../../../infrastructure/api/FinanceRepository';
import { applyScannerKey } from '../../../utils/scannerKeys';
import { isWrongKeyboardInput } from '../../../utils/errors';
import ConfirmDialog from '../../../components/ConfirmDialog.vue';
import { useAuthStore } from '../../../application/stores/auth';
import { useFormat } from '../../../composables/useFormat';

definePageMeta({ layout: 'admin' });

const { t, locale } = useI18n();
const f = useFormat();
useHead({ title: () => t('pos.title') });

interface HistoryEntry {
  transactionId?: number | string;
  studentName: string;
  shopName: string;
  amount: number;
  time: string;
  ok: boolean;
  refunded?: boolean;
  /** When the sale was made (ms), for the undo window. */
  at?: number;
  /** What was bought ("Pho ×1, Juice ×2"), for a cart sale. */
  items?: string;
  /** Sold by the signed-in cashier (only those can be undone here). */
  mine?: boolean;
}

interface LastResult {
  ok: boolean;
  amount?: number;
  balanceAfter?: number;
  error?: string;
  /** Kept from the sale for the "paid" popup (the cart and card are cleared at once). */
  studentName?: string;
  photoUrl?: string | null;
  items?: { name: string; quantity: number }[];
}

const PRESET_AMOUNTS = [3000, 5000, 7000, 10000, 15000, 20000, 25000, 30000];

const shops = ref<PosShop[]>([]);
const shopId = ref(0);
// A seller bound to a shop sells only for it (the server enforces this too).
const lockedShopId = ref<number | null>(null);
const contextLoaded = ref(false);
const undoMinutes = ref(10);
const lockedShop = computed(() => (lockedShopId.value ? shops.value.find((s) => s.shopId === lockedShopId.value) ?? null : null));
const shopLabel = (s: PosShop) => (locale.value === 'lo' ? s.shopNameLo || s.shopNameEn : s.shopNameEn || s.shopNameLo);
const now = ref(Date.now());
const mediaUrl = useMediaUrl();

// ── Products & cart ──
const products = ref<ShopProduct[]>([]);
const categories = ref<ShopCategory[]>([]);
const productCategory = ref<number | 'all' | 'none'>('all');
// The shop's categories that have something on sale (plus "no category" if needed).
const productCategories = computed(() => [
  { id: 'all' as const, label: t('shop_products.all') },
  ...categories.value
    .filter((c) => products.value.some((p) => p.categoryId === c.categoryId))
    .map((c) => ({ id: c.categoryId, label: (locale.value === 'lo' ? c.nameLo || c.nameEn : c.nameEn || c.nameLo) || '' })),
  ...(products.value.some((p) => !p.categoryId) ? [{ id: 'none' as const, label: t('shop_products.no_category') }] : []),
]);
const productSearch = ref('');
const shownProducts = computed(() => {
  const q = productSearch.value.trim().toLowerCase();
  return products.value.filter((p) =>
    (productCategory.value === 'all' || (productCategory.value === 'none' ? !p.categoryId : p.categoryId === productCategory.value))
    && (!q || p.nameLo.toLowerCase().includes(q) || (p.nameEn ?? '').toLowerCase().includes(q)));
});
const productName = (p: ShopProduct) => (locale.value === 'lo' ? p.nameLo || p.nameEn : p.nameEn || p.nameLo) || '';
const cart = ref<{ product: ShopProduct; quantity: number }[]>([]);
const cartTotal = computed(() => cart.value.reduce((s, l) => s + l.product.price * l.quantity, 0));
const cartQty = (productId: number) => cart.value.find((l) => l.product.productId === productId)?.quantity ?? 0;
function addToCart(p: ShopProduct) {
  const line = cart.value.find((l) => l.product.productId === p.productId);
  if (line) line.quantity = Math.min(99, line.quantity + 1);
  else cart.value.push({ product: p, quantity: 1 });
  focusUid();
}
function changeQty(productId: number, delta: number) {
  const line = cart.value.find((l) => l.product.productId === productId);
  if (!line) return;
  line.quantity += delta;
  if (line.quantity <= 0) cart.value = cart.value.filter((l) => l !== line);
  focusUid();
}
const LAST_SHOP_KEY = 'edusmart_pos_shop';
function onShopChange() {
  try { localStorage.setItem(LAST_SHOP_KEY, String(shopId.value)); } catch { /* storage unavailable */ }
  loadProducts();
  loadToday();
  focusUid();
}

async function loadProducts() {
  cart.value = [];
  if (!shopId.value) { products.value = []; return; }
  try {
    const forShop = lockedShopId.value ? undefined : shopId.value;
    const [res, cats] = await Promise.all([
      financeRepository.getShopProducts({ shopId: forShop, availableOnly: true }),
      financeRepository.getShopCategories(forShop),
    ]);
    products.value = res.products;
    categories.value = cats;
    productCategory.value = 'all';
  } catch {
    products.value = [];
  }
}
// Undo: a cashier's own sale, while the window is open (the server checks both too).
const canUndo = (h: HistoryEntry) => !!h.mine && !!h.at && now.value - h.at < undoMinutes.value * 60_000;
const cardUid = ref('');
const lookingUp = ref(false);
const lookupError = ref('');
const student = ref<PosCard['student'] | null>(null);
const wallet = ref<PosCard['wallet']>(null);
const scannedUid = ref('');
const amount = ref<number | null>(null);
const processing = ref(false);
const lastResult = ref<LastResult | null>(null);
// Today's sales at this shop, from the server: kept across refreshes and computers.
const history = ref<HistoryEntry[]>([]);
const todayTotals = ref({ saleCount: 0, netAmount: 0 });
const authStore = useAuthStore();
const HISTORY_PAGE = 30;
const historyCursor = ref<number | null>(null);
const loadingMore = ref(false);

/** First page of today's sales (after every sale too); `more` appends the next page. */
async function loadToday(more = false) {
  if (!shopId.value) { history.value = []; historyCursor.value = null; todayTotals.value = { saleCount: 0, netAmount: 0 }; return; }
  if (more && (!historyCursor.value || loadingMore.value)) return;
  if (more) loadingMore.value = true;
  try {
    const res = await financeRepository.getPosTodaySales({
      shopId: lockedShopId.value ? undefined : shopId.value,
      before: more ? historyCursor.value : null,
      limit: HISTORY_PAGE,
    });
    const me = authStore.user?.userId;
    const rows: HistoryEntry[] = res.sales.map((s) => ({
      transactionId: s.transactionId,
      studentName: (locale.value === 'lo' ? s.student.fullNameLo || s.student.fullNameEn : s.student.fullNameEn || s.student.fullNameLo) || s.student.studentCode,
      shopName: '',
      amount: s.amount,
      time: f.time(s.createdAt),
      ok: true,
      refunded: s.refunded,
      at: Date.parse(s.createdAt),
      mine: me != null && s.processedBy === me,
      ...(s.items.length ? { items: s.items.map((i) => `${(locale.value === 'lo' ? i.nameLo : i.nameEn || i.nameLo)} ×${i.quantity}`).join(', ') } : {}),
    }));
    history.value = more ? [...history.value, ...rows] : rows;
    historyCursor.value = res.nextCursor;
    todayTotals.value = res.totals;
  } catch {
    // The history is a convenience: a failed load never blocks selling.
  } finally {
    loadingMore.value = false;
  }
}

/** Load the next page when the list is scrolled near its end. */
function onHistoryScroll(e: Event) {
  const el = e.target as HTMLElement;
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) loadToday(true);
}

// Audio
const soundEnabled = ref(true);

// Undo refund modal
const refundModal = ref<{
  open: boolean;
  entry: HistoryEntry | null;
  busy: boolean;
  error: string;
}>({
  open: false,
  entry: null,
  busy: false,
  error: '',
});

const uidInput = ref<HTMLInputElement | null>(null);
const amountInput = ref<HTMLInputElement | null>(null);

const studentDisplayName = computed(() => {
  if (!student.value) return '';
  return (locale.value === 'lo' ? student.value.fullNameLo : student.value.fullNameEn) || student.value.fullNameEn;
});


// Web Audio API chime & buzzer
function playTone(freq: number, type: OscillatorType, duration: number, delay = 0) {
  if (!soundEnabled.value || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    setTimeout(() => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    }, delay);
  } catch {
    // No audio available: the sale still goes through.
  }
}

function playSuccessChime() {
  playTone(587.33, 'sine', 0.12, 0); // D5
  playTone(880, 'sine', 0.25, 110);   // A5
}

function playErrorBuzzer() {
  playTone(180, 'sawtooth', 0.22, 0);
  playTone(140, 'sawtooth', 0.3, 140);
}

// Known server refusals, shown in the cashier's language.
const SERVER_ERRORS: Record<string, string> = {
  'Card not found': 'pos.card_not_found',
  'Card has expired': 'pos.card_expired',
  'Insufficient balance': 'pos.err_insufficient',
  'This student has no wallet yet': 'pos.no_wallet',
  'Wallet is frozen. Cannot process transaction.': 'pos.frozen',
  'This shop is blocked for this student': 'pos.err_shop_blocked',
  'Amount exceeds the per-transaction spending limit': 'pos.err_per_tx',
  'This purchase would exceed the daily spending limit': 'pos.err_daily',
  'This purchase would exceed the weekly spending limit': 'pos.err_weekly',
  'Wallet balance changed concurrently — please retry the transaction': 'pos.err_retry',
  'A product is not sold by this shop': 'pos.err_product',
};

const posError = (err: unknown, fallbackKey: string) => {
  const message = getErrorMessage(err, '');
  if (message.startsWith('Card is ')) return t('pos.card_inactive');
  const key = SERVER_ERRORS[message];
  return key ? t(key) : message || t(fallbackKey);
};

function focusUid() {
  nextTick(() => {
    if (uidInput.value) uidInput.value.focus();
  });
}

function setPreset(val: number) {
  amount.value = val;
  if (amountInput.value) amountInput.value.focus();
}

function clearAmount() {
  amount.value = null;
  if (amountInput.value) amountInput.value.focus();
}

function resetStudent() {
  student.value = null;
  wallet.value = null;
  scannedUid.value = '';
  amount.value = null;
  cardUid.value = '';
  focusUid();
}

// USB readers type through the Windows layout; read the physical keys so a Lao layout still works.
// Once a UID has been looked up, the next typed character starts a new UID: a second
// tap must replace the last card, never append to it (that read as one long, unknown UID).
let uidSubmitted = false;
function onUidKey(event: KeyboardEvent) {
  if (event.key === 'Enter') return;
  const next = applyScannerKey(event, uidSubmitted ? '' : cardUid.value);
  if (next !== null) {
    cardUid.value = next;
    uidSubmitted = false;
  } else if (!['Shift', 'CapsLock', 'Tab'].includes(event.key)) {
    // Backspace, arrows ...: the person is correcting the UID by hand, keep it.
    uidSubmitted = false;
  }
}

/** How long the "paid" popup stays on screen. */
const SUCCESS_POPUP_MS = 2000;
let successTimer: ReturnType<typeof setTimeout> | null = null;
function closeResult() {
  if (successTimer) clearTimeout(successTimer);
  lastResult.value = null;
  focusUid();
}
let clock: ReturnType<typeof setInterval> | null = null;
onMounted(async () => {
  clock = setInterval(() => { now.value = Date.now(); }, 15_000);
  try {
    const ctx = await financeRepository.getPosContext();
    shops.value = ctx.shops;
    lockedShopId.value = ctx.lockedShopId;
    undoMinutes.value = ctx.undoMinutes;
    const firstShop = shops.value[0];
    // A seller: their shop. Staff: the shop used last on this device, else the first one,
    // so the products show straight away.
    let lastShop = 0;
    try { lastShop = Number(localStorage.getItem(LAST_SHOP_KEY)) || 0; } catch { /* storage unavailable */ }
    if (!ctx.lockedShopId && shops.value.some((s) => s.shopId === lastShop)) shopId.value = lastShop;
    else if (firstShop) shopId.value = firstShop.shopId;
    await loadProducts();
    await loadToday();
  } catch (err) {
    lookupError.value = getErrorMessage(err);
  } finally {
    contextLoaded.value = true;
  }
  focusUid();
});
onUnmounted(() => {
  if (clock) clearInterval(clock);
  if (successTimer) clearTimeout(successTimer);
});

async function lookupCard() {
  if (!cardUid.value || !shopId.value) return;
  uidSubmitted = true;
  if (isWrongKeyboardInput(cardUid.value)) {
    lookupError.value = `${t('attendance_simulator.wrong_keyboard')} (${cardUid.value})`;
    cardUid.value = '';
    playErrorBuzzer();
    focusUid();
    return;
  }
  lookingUp.value = true;
  lookupError.value = '';
  student.value = null;
  wallet.value = null;
  scannedUid.value = '';
  lastResult.value = null;

  try {
    const res = await financeRepository.lookupPosCard(cardUid.value);
    student.value = res.student;
    wallet.value = res.wallet;
    scannedUid.value = res.cardUid;

    // A cart is paid as soon as the card is read.
    if (cart.value.length) {
      await handlePurchase();
      return;
    }

    await nextTick();
    if (amountInput.value) amountInput.value.focus();
  } catch (err) {
    // Name the UID that was read, so a card not yet registered is easy to look up.
    lookupError.value = `${posError(err, 'pos.lookup_failed')} (${cardUid.value})`;
    playErrorBuzzer();
    focusUid();
    uidInput.value?.select();
  } finally {
    lookingUp.value = false;
  }
}

async function handlePurchase() {
  const lines = cart.value.map((l) => ({ productId: l.product.productId, quantity: l.quantity }));
  if (!student.value || !shopId.value) return;
  if (!lines.length && (!amount.value || amount.value <= 0)) return;
  processing.value = true;
  lastResult.value = null;

  const chargedAmount = lines.length ? cartTotal.value : (amount.value ?? 0);

  try {
    const res = await financeRepository.processTransaction({
      cardUid: scannedUid.value,
      shopId: shopId.value,
      ...(lines.length ? { items: lines } : { amount: chargedAmount }),
    });

    lastResult.value = {
      ok: true,
      amount: res.amount,
      balanceAfter: res.balanceAfter,
      studentName: studentDisplayName.value,
      photoUrl: student.value?.photoUrl ?? null,
      items: cart.value.map((l) => ({ name: productName(l.product), quantity: l.quantity })),
    };
    if (successTimer) clearTimeout(successTimer);
    successTimer = setTimeout(() => {
      if (lastResult.value?.ok) lastResult.value = null;
    }, SUCCESS_POPUP_MS);
    playSuccessChime();

    cart.value = [];
    loadToday();

    amount.value = null;
    cardUid.value = '';
    student.value = null;
    wallet.value = null;
    scannedUid.value = '';

    focusUid();
  } catch (err) {
    const errorMsg = posError(err, 'pos.transaction_failed');
    lastResult.value = { ok: false, error: errorMsg };
    playErrorBuzzer();

    focusUid();
  } finally {
    processing.value = false;
  }
}

function openRefundModal(entry: HistoryEntry) {
  refundModal.value = {
    open: true,
    entry,
    busy: false,
    error: '',
  };
}

async function handleRefundConfirm() {
  const entry = refundModal.value.entry;
  if (!entry || !entry.transactionId) return;

  refundModal.value.busy = true;
  refundModal.value.error = '';

  try {
    await financeRepository.undoPosSale(Number(entry.transactionId));
    entry.refunded = true;
    playSuccessChime();
    refundModal.value.open = false;
    loadToday();
  } catch (err) {
    const message = getErrorMessage(err, '');
    refundModal.value.error = message.startsWith('Sales can only be undone within')
      ? t('pos.undo_too_late', { minutes: undoMinutes.value })
      : message || t('common.error_occurred');
    playErrorBuzzer();
  } finally {
    refundModal.value.busy = false;
  }
}
</script>

<style scoped>
/* Payment result dialog: card pops in, the icon draws itself, a ring pulses once, and a bar counts down. */
.result-card {
  animation: paid-pop 320ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.result-draw {
  stroke-dasharray: 30;
  stroke-dashoffset: 30;
  animation: paid-draw 380ms 180ms ease-out forwards;
}
.result-ring {
  animation: paid-ring 900ms 120ms ease-out both;
}
.result-timer {
  animation-name: paid-timer;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
@keyframes paid-pop {
  from { opacity: 0; transform: translateY(12px) scale(0.92); }
  to { opacity: 1; transform: none; }
}
@keyframes paid-draw {
  to { stroke-dashoffset: 0; }
}
@keyframes paid-ring {
  from { opacity: 0.9; transform: scale(1); }
  to { opacity: 0; transform: scale(1.7); }
}
@keyframes paid-timer {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}
@media (prefers-reduced-motion: reduce) {
  .result-card, .result-draw, .result-ring { animation: none; stroke-dashoffset: 0; }
}
</style>
