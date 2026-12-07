<template>
  <div class="flex flex-col gap-5">
    <!-- Search, shop (fixed for a seller) + filters + add -->
    <div class="flex flex-wrap items-end gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('shop_products.search')" />
      <div v-if="lockedShopId" class="flex flex-col gap-1">
        <p class="input-field flex items-center gap-2 font-semibold bg-surface-2 min-w-[14rem]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          {{ shopLabel(lockedShop) }}
        </p>
      </div>
      <div v-else class="relative min-w-[16rem]">
        <AppSelect id="pp-shop" v-model.number="shopId" class="input-field" :class="{ 'pr-16': shopId }" :aria-label="$t('pos.select_shop')" @change="load">
          <option :value="0" disabled>{{ $t('pos.choose_shop') }}</option>
          <option v-for="s in shops" :key="s.shopId" :value="s.shopId">{{ shopLabel(s) }}</option>
        </AppSelect>
        <button
          v-if="shopId"
          type="button"
          class="absolute right-8 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded text-ink-subtle hover:text-ink hover:bg-surface-2"
          :aria-label="$t('common.clear')"
          :title="$t('common.clear')"
          @click="clearShop"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.25" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <AppSelect v-model="category" class="input-field w-full sm:w-52" :aria-label="$t('shop_products.category')">
        <option v-for="tab in categoryTabs" :key="tab.id" :value="tab.id">{{ tab.id === 'all' ? $t('shop_products.all_categories') : tab.label }}</option>
      </AppSelect>
      <button v-if="canEdit" type="button" class="btn-primary ml-auto" :disabled="!shopId" @click="openCreate">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('shop_products.add') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !products.length" />
      <EmptyState v-else-if="!shopId" :title="$t('shop_products.pick_shop_products')" size="sm" />
      <EmptyState v-else-if="!filtered.length" :title="products.length ? $t('common.empty') : $t('shop_products.empty')" size="sm" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th class="w-20" />
              <th>{{ $t('shop_products.name') }}</th>
              <th>{{ $t('shop_products.category') }}</th>
              <th class="text-right">{{ $t('shop_products.price') }}</th>
              <th class="text-center">{{ $t('shop_products.on_sale') }}</th>
              <th v-if="canEdit" class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in paged" :key="p.productId" :class="p.isAvailable ? '' : 'opacity-60'">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td>
                <img v-if="p.photoUrl" :src="mediaUrl(p.photoUrl) ?? ''" :alt="p.nameLo" loading="lazy" class="w-14 h-14 max-w-none shrink-0 rounded-lg object-cover border border-line">
                <div v-else class="w-14 h-14 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-ink-subtle text-sm font-bold">{{ p.nameLo.charAt(0) }}</div>
              </td>
              <td>
                <p class="text-sm font-semibold">{{ productName(p) }}</p>
                <p v-if="locale === 'lo' && p.nameEn" class="text-[11px] text-ink-muted">{{ p.nameEn }}</p>
              </td>
              <td class="text-xs">{{ categoryName(p.categoryId) || '—' }}</td>
              <td class="text-right text-sm font-bold tnum">{{ f.kip(p.price) }}</td>
              <td class="text-center">
                <label class="relative inline-flex items-center" :class="canEdit ? 'cursor-pointer' : 'cursor-default'">
                  <input type="checkbox" class="sr-only peer" :checked="p.isAvailable" :disabled="!canEdit || p.busy" :aria-label="$t('shop_products.on_sale')" @change="toggleAvailable(p)">
                  <div class="w-9 h-5 bg-slate-300 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-success" />
                </label>
              </td>
              <td v-if="canEdit" class="text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openEdit(p)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="askDelete(p)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        v-if="filtered.length"
        :current-page="page"
        :total-pages="totalPages"
        :total="filtered.length"
        :page-size="pageSize"
        @update:page="(p) => (page = p)"
        @update:page-size="(size) => { pageSize = size; page = 1; }"
      />
    </section>

    <!-- Add / edit -->
    <AppModal :open="modal.open" :title="modal.product ? $t('shop_products.edit') : $t('shop_products.add')" @update:open="modal.open = $event">
      <form id="product-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3" @submit.prevent="save">
        <FormField :label="$t('shop_products.name_lo')" required for="pp-name-lo">
          <input id="pp-name-lo" v-model.trim="form.nameLo" required maxlength="100" lang="lo" class="input-field">
        </FormField>
        <FormField :label="$t('shop_products.name_en')" for="pp-name-en">
          <input id="pp-name-en" v-model.trim="form.nameEn" maxlength="100" lang="en" class="input-field">
        </FormField>
        <FormField :label="$t('shop_products.category')" for="pp-category">
          <AppSelect id="pp-category" v-model.number="form.categoryId" class="input-field">
            <option :value="0">{{ $t('shop_products.no_category') }}</option>
            <option v-for="c in categories" :key="c.categoryId" :value="c.categoryId">{{ pick(c.nameLo, c.nameEn) }}</option>
          </AppSelect>
        </FormField>
        <FormField :label="`${$t('shop_products.price')} (₭)`" required for="pp-price">
          <input id="pp-price" v-model="priceText" required inputmode="numeric" class="input-field tnum font-semibold" placeholder="15,000">
        </FormField>
        <div class="sm:col-span-2 flex flex-col gap-1.5">
          <span class="text-sm font-semibold">{{ $t('shop_products.photo') }}</span>
          <div
            class="flex flex-col sm:flex-row gap-4 rounded-xl border-2 border-dashed p-3 transition-colors"
            :class="dragging ? 'border-primary bg-primary-soft/40' : 'border-line bg-surface-2/40'"
            @dragover.prevent="dragging = true"
            @dragleave.prevent="dragging = false"
            @drop.prevent="onDrop"
          >
            <!-- 4:3 like the point-of-sale tiles -->
            <div class="relative w-full sm:w-48 aspect-[4/3] shrink-0 rounded-lg overflow-hidden bg-surface border border-line">
              <img v-if="photoPreview" :src="photoPreview" alt="" class="absolute inset-0 w-full h-full max-w-none object-cover">
              <div v-else class="absolute inset-0 flex flex-col items-center justify-center gap-1 text-ink-subtle">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <span class="text-xs">{{ $t('shop_products.no_photo') }}</span>
              </div>
              <span v-if="photoFile" class="absolute top-1.5 left-1.5 rounded-full bg-primary text-white text-[10px] font-bold px-2 py-0.5">{{ $t('shop_products.new_photo') }}</span>
            </div>
            <div class="flex flex-col justify-center gap-2 min-w-0">
              <p class="text-xs text-ink-muted">{{ $t('shop_products.photo_hint') }}</p>
              <div class="flex flex-wrap gap-2">
                <label for="pp-photo" class="btn-secondary text-xs cursor-pointer">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  {{ photoPreview ? $t('shop_products.change_photo') : $t('shop_products.choose_photo') }}
                </label>
                <input id="pp-photo" ref="photoInput" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onPhoto">
                <button v-if="photoFile" type="button" class="btn-secondary text-xs" @click="clearNewPhoto">{{ $t('shop_products.keep_old_photo') }}</button>
                <button v-else-if="modal.product?.photoUrl" type="button" class="btn-secondary text-xs text-danger" @click="removePhoto">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  {{ $t('shop_products.remove_photo') }}
                </button>
              </div>
              <p v-if="photoFile" class="text-[11px] text-ink-subtle truncate">{{ photoFile.name }} · {{ $t('shop_products.saved_on_save') }}</p>
            </div>
          </div>
        </div>
        <!-- On sale: the same switch as in the table -->
        <label class="sm:col-span-2 flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5 cursor-pointer">
          <span>
            <span class="block text-sm font-semibold">{{ $t('shop_products.on_sale') }}</span>
            <span class="block text-xs text-ink-muted">{{ $t('shop_products.on_sale_hint') }}</span>
          </span>
          <span class="relative inline-flex items-center shrink-0">
            <input v-model="form.isAvailable" type="checkbox" class="sr-only peer">
            <span class="w-10 h-6 bg-slate-300 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-success" />
          </span>
        </label>
        <p v-if="modal.error" role="alert" class="sm:col-span-2 text-sm text-danger">{{ modal.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="modal.saving" @click="modal.open = false">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" form="product-form" class="btn-primary" :disabled="modal.saving">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ modal.saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue';
import { financeRepository, type PosShop, type ShopCategory, type ShopProduct } from '../../../infrastructure/api/FinanceRepository';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';
import { getErrorMessage } from '../../../utils/errors';

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const f = useFormat();
const dialog = useDialog();
const toast = useToast();
const mediaUrl = useMediaUrl();
useHead({ title: () => t('shop_products.title') });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const shopLabel = (s: PosShop | null | undefined) => (s ? pick(s.shopNameLo, s.shopNameEn) : '');
const productName = (p: ShopProduct) => pick(p.nameLo, p.nameEn);

// ── Shop: a seller's own (locked); staff pick one ──
const authStore = useAuthStore();
const shops = ref<PosShop[]>([]);
const shopId = ref(0);
const lockedShopId = ref<number | null>(null);
const lockedShop = computed(() => shops.value.find((s) => s.shopId === lockedShopId.value) ?? null);
// A bound seller edits their own shop's products; other staff need the shop permission.
const canEdit = computed(() => !!lockedShopId.value || hasPermission(authStore.permissions, 'finance.shops_manage'));
const staffShopId = computed(() => (lockedShopId.value ? undefined : shopId.value || undefined));

// ── Products ──
type Row = ShopProduct & { busy?: boolean };
const products = ref<Row[]>([]);
const loading = ref(false);
const search = ref('');
// Tabs: all, each of the shop's categories, and "no category" when some product has none.
const categories = ref<ShopCategory[]>([]);
const category = ref<number | 'all' | 'none'>('all');
const categoryName = (id: number | null) => {
  const c = categories.value.find((x) => x.categoryId === id);
  return c ? pick(c.nameLo, c.nameEn) : '';
};
const categoryTabs = computed(() => [
  { id: 'all' as const, label: t('shop_products.all') },
  ...categories.value.map((c) => ({ id: c.categoryId, label: pick(c.nameLo, c.nameEn) })),
  ...(products.value.some((p) => !p.categoryId) ? [{ id: 'none' as const, label: t('shop_products.no_category') }] : []),
]);
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return products.value.filter((p) =>
    (category.value === 'all' || (category.value === 'none' ? !p.categoryId : p.categoryId === category.value))
    && (!q || p.nameLo.toLowerCase().includes(q) || (p.nameEn ?? '').toLowerCase().includes(q)));
});
// Pages of the filtered list; a new filter or shop starts again at page 1.
const page = ref(1);
const pageSize = ref(15);
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)));
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
watch([search, category, shopId], () => { page.value = 1; });
watch(totalPages, (n) => { if (page.value > n) page.value = n; });

/** Back to no shop chosen. */
function clearShop() {
  shopId.value = 0;
  products.value = [];
  categories.value = [];
  category.value = 'all';
}

async function load() {
  if (!shopId.value) return;
  loading.value = true;
  try {
    const [list, cats] = await Promise.all([
      financeRepository.getShopProducts({ shopId: staffShopId.value }),
      financeRepository.getShopCategories(staffShopId.value),
    ]);
    products.value = list.products;
    categories.value = cats;
    if (typeof category.value === 'number' && !cats.some((c) => c.categoryId === category.value)) category.value = 'all';
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
}

async function toggleAvailable(p: Row) {
  p.busy = true;
  try {
    const updated = await financeRepository.updateShopProduct(p.productId, { isAvailable: !p.isAvailable, shopId: staffShopId.value });
    Object.assign(p, updated);
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    p.busy = false;
  }
}

// ── Add / edit ──
const modal = reactive({ open: false, saving: false, error: '', product: null as ShopProduct | null });
const form = reactive({ nameLo: '', nameEn: '', categoryId: 0, price: 0, isAvailable: true });
const priceText = computed({
  get: () => (form.price ? form.price.toLocaleString('en-US') : ''),
  set: (v: string) => { form.price = Number(v.replace(/\D/g, '')) || 0; },
});
const photoFile = ref<File | null>(null);
const photoPreview = computed(() => (photoFile.value ? URL.createObjectURL(photoFile.value) : modal.product?.photoUrl ? mediaUrl(modal.product.photoUrl) ?? '' : ''));
const photoInput = ref<HTMLInputElement | null>(null);
const dragging = ref(false);
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const onPhoto = (e: Event) => { photoFile.value = (e.target as HTMLInputElement).files?.[0] ?? null; };
function onDrop(e: DragEvent) {
  dragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file && IMAGE_TYPES.includes(file.type)) photoFile.value = file;
}
function clearNewPhoto() {
  photoFile.value = null;
  if (photoInput.value) photoInput.value.value = '';
}

function openCreate() {
  Object.assign(form, { nameLo: '', nameEn: '', categoryId: typeof category.value === 'number' ? category.value : 0, price: 0, isAvailable: true });
  Object.assign(modal, { open: true, saving: false, error: '', product: null });
  photoFile.value = null;
}
function openEdit(p: ShopProduct) {
  Object.assign(form, { nameLo: p.nameLo, nameEn: p.nameEn ?? '', categoryId: p.categoryId ?? 0, price: p.price, isAvailable: p.isAvailable });
  Object.assign(modal, { open: true, saving: false, error: '', product: p });
  photoFile.value = null;
}

async function save() {
  if (!form.price) { modal.error = t('shop_products.price_required'); return; }
  modal.saving = true;
  modal.error = '';
  try {
    const payload = { nameLo: form.nameLo, nameEn: form.nameEn || null, categoryId: form.categoryId || null, price: form.price, isAvailable: form.isAvailable, shopId: staffShopId.value };
    const product = modal.product
      ? await financeRepository.updateShopProduct(modal.product.productId, payload)
      : await financeRepository.createShopProduct(payload);
    if (photoFile.value) await financeRepository.uploadShopProductPhoto(product.productId, photoFile.value, staffShopId.value);
    modal.open = false;
    toast.success(t(modal.product ? 'toast.updated' : 'toast.created', { name: t('entity.product') }));
    await load();
  } catch (err) {
    modal.error = getErrorMessage(err);
  } finally {
    modal.saving = false;
  }
}

async function removePhoto() {
  if (!modal.product) return;
  try {
    modal.product = await financeRepository.deleteShopProductPhoto(modal.product.productId, staffShopId.value);
    toast.success(t('toast.deleted', { name: t('entity.photo') }));
    await load();
  } catch (err) {
    modal.error = getErrorMessage(err);
  }
}

function askDelete(p: ShopProduct) {
  dialog.confirm({
    message: t('shop_products.delete_confirm', { name: productName(p) }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    successMessage: t('toast.deleted', { name: t('entity.product') }),
    onConfirm: async () => {
      await financeRepository.deleteShopProduct(p.productId, staffShopId.value);
      await load();
    },
  });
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
  const fromLink = Number(useRoute().query.shopId);
  if (!lockedShopId.value && shops.value.some((s) => s.shopId === fromLink)) shopId.value = fromLink;
  else if ((lockedShopId.value || shops.value.length === 1) && first) shopId.value = first.shopId;
  await load();
});
</script>
