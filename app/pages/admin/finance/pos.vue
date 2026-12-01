<template>
  <div class="flex flex-col gap-6">
    <!-- Header + Search & Sound Row -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <SearchInput v-model="searchQuery" class="flex-1 max-w-md" :placeholder="$t('pos.search_placeholder')" @keydown.enter.prevent="handleTopSearch" />

      <div class="flex items-center gap-3 shrink-0 sm:ml-auto">
        <!-- Sound toggle -->
        <button
          type="button"
          class="btn-secondary flex items-center gap-2 text-xs"
          :class="soundEnabled ? 'text-primary font-semibold' : 'text-ink-subtle'"
          @click="soundEnabled = !soundEnabled"
        >
          <svg v-if="soundEnabled" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
          <span>{{ $t('pos.sound_enabled') }}</span>
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left: scan + student info -->
      <div class="lg:col-span-2 flex flex-col gap-5">
        <!-- Shop selector & Mode -->
        <section class="panel p-5">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div v-if="lockedShop" class="flex flex-col gap-1">
              <span class="text-xs font-semibold text-ink-muted">{{ $t('pos.your_shop') }}</span>
              <p class="input-field flex items-center gap-2 font-semibold bg-surface-2">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                {{ shopLabel(lockedShop) }}
              </p>
            </div>
            <p v-else-if="contextLoaded && lockedShopId && !lockedShop" role="alert" class="text-sm text-danger">{{ $t('pos.your_shop_inactive') }}</p>
            <FormField v-else v-slot="{ id }" :label="$t('pos.select_shop')">
              <AppSelect :id="id" v-model.number="shopId" @change="loadProducts(); focusUid()">
                <option :value="0" disabled>{{ $t('pos.choose_shop') }}</option>
                <option v-for="s in shops" :key="s.shopId" :value="s.shopId">
                  {{ locale === 'lo' ? s.shopNameLo : s.shopNameEn }}
                  <template v-if="s.locationLo || s.locationEn"> — {{ locale === 'lo' ? (s.locationLo || s.locationEn) : (s.locationEn || s.locationLo) }}</template>
                </option>
              </AppSelect>
            </FormField>

            <!-- Fixed price mode toggle for rapid lunch queue -->
            <div class="min-h-9 px-3 py-2 rounded border border-line bg-surface-2/60 flex flex-col gap-2">
              <div class="flex items-center justify-between gap-3">
                <span class="text-xs font-semibold text-ink">
                  {{ locale === 'lo' ? 'ໂໝດລາຄາຄົງທີ່ (ຄິວຍາວ)' : 'Fixed Price Mode (Rapid Queue)' }}
                </span>
                <label class="relative inline-flex items-center cursor-pointer shrink-0">
                  <input v-model="fixedPriceMode" type="checkbox" class="sr-only peer">
                  <div class="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                </label>
              </div>
              <div v-if="fixedPriceMode" class="flex items-center gap-2">
                <input
                  v-model.number="fixedAmount"
                  type="number"
                  min="1000"
                  step="1000"
                  class="input-field text-sm font-bold py-1 px-2.5 tnum text-primary"
                  placeholder="15000"
                >
                <span class="text-xs text-ink-muted">₭</span>
              </div>
            </div>
          </div>
        </section>

        <!-- The shop's products: tap to add to the cart, then the student taps their card -->
        <section v-if="products.length" class="panel p-4 flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-sm font-semibold text-ink mr-auto">{{ $t('shop_products.title') }}</h3>
            <div class="inline-flex flex-wrap rounded-lg border border-line bg-surface p-0.5 text-xs">
              <button
                v-for="tab in productCategories"
                :key="tab.id"
                type="button"
                class="px-3 py-1 rounded-md font-semibold transition-colors"
                :class="productCategory === tab.id ? 'bg-primary-soft text-primary-ink' : 'text-ink-muted hover:text-ink'"
                @click="productCategory = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 max-h-[46vh] overflow-y-auto pr-1">
            <button
              v-for="p in shownProducts"
              :key="p.productId"
              type="button"
              class="relative rounded-lg border border-line bg-surface hover:border-primary hover:bg-primary-soft/40 active:scale-95 transition-all text-left overflow-hidden"
              @click="addToCart(p)"
            >
              <img v-if="p.photoUrl" :src="mediaUrl(p.photoUrl) ?? ''" :alt="productName(p)" class="w-full h-20 object-cover">
              <div class="p-2">
                <p class="text-xs font-semibold leading-tight line-clamp-2 min-h-[2rem]">{{ productName(p) }}</p>
                <p class="text-sm font-bold tnum text-primary mt-0.5">{{ f.kip(p.price) }}</p>
              </div>
              <span v-if="cartQty(p.productId)" class="absolute top-1 right-1 min-w-6 h-6 px-1.5 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center tnum">{{ cartQty(p.productId) }}</span>
            </button>
          </div>
        </section>

        <!-- Card scan input with live indicator -->
        <section class="panel p-5">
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

        <!-- Result alert banner -->
        <section
          v-if="lastResult"
          class="panel p-5 border-l-4 transition-all"
          :class="lastResult.ok ? 'border-l-success bg-success/5' : 'border-l-danger bg-danger/5'"
        >
          <div v-if="lastResult.ok" class="flex items-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-success shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <p class="font-bold text-success text-base">{{ $t('pos.success') }}</p>
              <p class="text-sm text-ink-muted">{{ $t('pos.deducted', { amount: f.kip(lastResult.amount) }) }}</p>
              <p class="text-sm text-ink-muted">{{ $t('pos.new_balance', { balance: f.kip(lastResult.balanceAfter) }) }}</p>
            </div>
          </div>
          <div v-else class="flex items-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-danger shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
            <div>
              <p class="font-bold text-danger text-base">{{ $t('pos.failed') }}</p>
              <p class="text-sm text-ink-muted">{{ lastResult.error }}</p>
            </div>
          </div>
        </section>
      </div>

      <!-- Right: cart, session history & quick refund -->
      <div class="flex flex-col gap-4">
        <section v-if="products.length" class="panel p-5 flex flex-col gap-3" :class="cart.length ? 'border-primary/50' : ''">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold uppercase tracking-wider text-ink-subtle">{{ $t('pos.cart') }}</h3>
            <button v-if="cart.length" type="button" class="text-xs text-danger hover:underline font-medium" @click="clearCart">{{ $t('pos.clear_cart') }}</button>
          </div>
          <p v-if="!cart.length" class="text-sm text-ink-subtle">{{ $t('pos.cart_empty') }}</p>
          <ul v-else class="flex flex-col divide-y divide-line">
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

        <section class="panel p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-semibold uppercase tracking-wider text-ink-subtle">{{ $t('pos.session_history') }}</h3>
            <span class="text-xs text-ink-muted tnum">{{ history.length }} {{ $t('pos.transactions') }}</span>
          </div>
          <EmptyState v-if="!history.length" :title="$t('pos.no_transactions')" size="sm" />
          <EmptyState v-else-if="!filteredHistory.length" icon="search" :title="$t('common.empty')" size="sm" />
          <ul v-else class="flex flex-col gap-2 max-h-[60vh] overflow-y-auto divide-y divide-line">
            <li v-for="(h, i) in filteredHistory" :key="i" class="flex items-center justify-between gap-2 py-2.5">
              <div class="min-w-0">
                <p class="text-sm font-semibold truncate">{{ h.studentName }}</p>
                <p class="text-xs text-ink-muted">{{ h.time }} · {{ h.shopName }}</p>
                <p v-if="h.items" class="text-[11px] text-ink-subtle truncate" :title="h.items">{{ h.items }}</p>
                <span v-if="h.refunded" class="inline-block mt-0.5 text-[10px] font-bold text-amber-500 uppercase tracking-wide">
                  {{ $t('wallets_admin.refunded') }}
                </span>
              </div>
              <div class="text-right flex flex-col items-end gap-1">
                <span class="text-sm font-bold tnum whitespace-nowrap" :class="h.refunded ? 'text-slate-400 line-through' : (h.ok ? 'text-success' : 'text-danger')">
                  {{ h.ok ? '-' + f.kip(h.amount) : $t('pos.failed') }}
                </span>
                <button
                  v-if="h.ok && !h.refunded && h.transactionId && canUndo(h)"
                  type="button"
                  class="text-[11px] text-red-500 hover:underline font-semibold"
                  @click="openRefundModal(h)"
                >
                  {{ $t('pos.undo') }}
                </button>
              </div>
            </li>
          </ul>
        </section>

        <section class="panel p-5 bg-gradient-to-br from-primary/10 via-transparent to-transparent">
          <h3 class="text-sm font-semibold uppercase tracking-wider text-ink-subtle mb-1">{{ $t('pos.session_total') }}</h3>
          <p class="text-3xl font-extrabold tnum text-primary">{{ f.kip(sessionTotal) }}</p>
          <p class="text-xs text-ink-muted mt-1">{{ successCount }} {{ $t('pos.successful') }}</p>
        </section>
      </div>
    </div>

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
}

interface LastResult {
  ok: boolean;
  amount?: number;
  balanceAfter?: number;
  error?: string;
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
const shownProducts = computed(() => products.value.filter((p) =>
  productCategory.value === 'all' || (productCategory.value === 'none' ? !p.categoryId : p.categoryId === productCategory.value)));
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
function clearCart() {
  cart.value = [];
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
const canUndo = (h: HistoryEntry) => !!h.at && now.value - h.at < undoMinutes.value * 60_000;
const cardUid = ref('');
const searchQuery = ref('');
const lookingUp = ref(false);
const lookupError = ref('');
const student = ref<PosCard['student'] | null>(null);
const wallet = ref<PosCard['wallet']>(null);
const scannedUid = ref('');
const amount = ref<number | null>(null);
const processing = ref(false);
const lastResult = ref<LastResult | null>(null);
const history = ref<HistoryEntry[]>([]);

const filteredHistory = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return history.value;
  return history.value.filter(h =>
    h.studentName.toLowerCase().includes(q) ||
    h.shopName.toLowerCase().includes(q) ||
    String(h.amount).includes(q)
  );
});

function handleTopSearch() {
  if (!searchQuery.value) return;
  cardUid.value = searchQuery.value.trim();
  lookupCard();
}

// Audio & Rapid mode
const soundEnabled = ref(true);
const fixedPriceMode = ref(false);
const fixedAmount = ref<number>(15000);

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

const sessionTotal = computed(() =>
  history.value.filter(h => h.ok && !h.refunded).reduce((sum, h) => sum + h.amount, 0),
);

const successCount = computed(() => history.value.filter(h => h.ok && !h.refunded).length);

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
function onUidKey(event: KeyboardEvent) {
  if (event.key === 'Enter') return;
  const next = applyScannerKey(event, cardUid.value);
  if (next !== null) cardUid.value = next;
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
    if ((ctx.lockedShopId || shops.value.length === 1) && firstShop) shopId.value = firstShop.shopId;
    await loadProducts();
  } catch (err) {
    lookupError.value = getErrorMessage(err);
  } finally {
    contextLoaded.value = true;
  }
  focusUid();
});
onUnmounted(() => {
  if (clock) clearInterval(clock);
});

async function lookupCard() {
  if (!cardUid.value || !shopId.value) return;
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

    // In fixed price mode: charge immediately!
    if (fixedPriceMode.value && fixedAmount.value && fixedAmount.value > 0) {
      amount.value = fixedAmount.value;
      await handlePurchase();
      return;
    }

    await nextTick();
    if (amountInput.value) amountInput.value.focus();
  } catch (err) {
    lookupError.value = posError(err, 'pos.lookup_failed');
    playErrorBuzzer();
    focusUid();
  } finally {
    lookingUp.value = false;
  }
}

async function handlePurchase() {
  const lines = cart.value.map((l) => ({ productId: l.product.productId, quantity: l.quantity }));
  const itemsText = cart.value.map((l) => `${productName(l.product)} ×${l.quantity}`).join(', ');
  if (!student.value || !shopId.value) return;
  if (!lines.length && (!amount.value || amount.value <= 0)) return;
  processing.value = true;
  lastResult.value = null;

  const shopName = (() => {
    const s = shops.value.find(sh => sh.shopId === shopId.value);
    return s ? shopLabel(s) : '';
  })();

  const chargedAmount = lines.length ? cartTotal.value : (amount.value ?? 0);
  const currentStudentName = studentDisplayName.value;

  try {
    const res = await financeRepository.processTransaction({
      cardUid: scannedUid.value,
      shopId: shopId.value,
      ...(lines.length ? { items: lines } : { amount: chargedAmount }),
    });

    lastResult.value = { ok: true, amount: res.amount, balanceAfter: res.balanceAfter };
    playSuccessChime();

    history.value.unshift({
      transactionId: res.transactionId,
      studentName: currentStudentName,
      shopName,
      amount: res.amount,
      time: f.time(new Date()),
      ok: true,
      at: Date.now(),
      ...(itemsText ? { items: itemsText } : {}),
    });
    cart.value = [];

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

    history.value.unshift({
      studentName: currentStudentName,
      shopName,
      amount: chargedAmount || 0,
      time: f.time(new Date()),
      ok: false,
    });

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
