<template>
  <div class="flex flex-col gap-5">
    <!-- Shop (fixed for a seller) + filters + add -->
    <div class="flex flex-wrap items-end gap-3">
      <div v-if="lockedShopId" class="flex flex-col gap-1">
        <span class="text-xs font-semibold text-ink-muted">{{ $t('pos.your_shop') }}</span>
        <p class="input-field flex items-center gap-2 font-semibold bg-surface-2 min-w-[14rem]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          {{ shopLabel(lockedShop) }}
        </p>
      </div>
      <FormField v-else :label="$t('pos.select_shop')" for="pp-shop" class="min-w-[16rem]">
        <AppSelect id="pp-shop" v-model.number="shopId" class="input-field" @change="load">
          <option :value="0" disabled>{{ $t('pos.choose_shop') }}</option>
          <option v-for="s in shops" :key="s.shopId" :value="s.shopId">{{ shopLabel(s) }}</option>
        </AppSelect>
      </FormField>

      <SearchInput v-model="search" class="w-full sm:w-64" :placeholder="$t('shop_products.search')" />
      <div class="inline-flex flex-wrap rounded-lg border border-line bg-surface p-0.5 text-xs">
        <button
          v-for="tab in categoryTabs"
          :key="tab.id"
          type="button"
          class="px-3 py-1.5 rounded-md font-semibold transition-colors"
          :class="category === tab.id ? 'bg-primary-soft text-primary-ink' : 'text-ink-muted hover:text-ink'"
          @click="category = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
      <button v-if="canEdit" type="button" class="btn-secondary text-xs" :disabled="!shopId" @click="catModal.open = true">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5a1.99 1.99 0 011.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" /></svg>
        {{ $t('shop_products.manage_categories') }}
      </button>
      <button v-if="canEdit" type="button" class="btn-primary ml-auto" :disabled="!shopId" @click="openCreate">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('shop_products.add') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="loading && !products.length" />
      <EmptyState v-else-if="!shopId" :title="$t('pos.choose_shop')" size="sm" />
      <EmptyState v-else-if="!filtered.length" :title="products.length ? $t('common.empty') : $t('shop_products.empty')" size="sm" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th class="w-14" />
              <th>{{ $t('shop_products.name') }}</th>
              <th>{{ $t('shop_products.category') }}</th>
              <th class="text-right">{{ $t('shop_products.price') }}</th>
              <th class="text-center">{{ $t('shop_products.on_sale') }}</th>
              <th v-if="canEdit" class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in filtered" :key="p.productId" :class="p.isAvailable ? '' : 'opacity-60'">
              <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
              <td>
                <img v-if="p.photoUrl" :src="mediaUrl(p.photoUrl) ?? ''" :alt="p.nameLo" class="w-10 h-10 rounded-lg object-cover border border-line">
                <div v-else class="w-10 h-10 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-ink-subtle text-xs font-bold">{{ p.nameLo.charAt(0) }}</div>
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
        <FormField :label="$t('shop_products.photo')" for="pp-photo" class="sm:col-span-2">
          <div class="flex items-center gap-3">
            <img v-if="photoPreview" :src="photoPreview" alt="" class="w-14 h-14 rounded-lg object-cover border border-line">
            <input id="pp-photo" type="file" accept="image/jpeg,image/png,image/webp" class="input-field" @change="onPhoto">
            <button v-if="modal.product?.photoUrl && !photoFile" type="button" class="btn-secondary text-xs shrink-0" @click="removePhoto">{{ $t('shop_products.remove_photo') }}</button>
          </div>
        </FormField>
        <label class="sm:col-span-2 flex items-center gap-2 text-sm">
          <input v-model="form.isAvailable" type="checkbox" class="h-4 w-4 accent-primary">
          {{ $t('shop_products.on_sale') }}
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

    <!-- The shop's own categories -->
    <AppModal :open="catModal.open" :title="$t('shop_products.manage_categories')" :subtitle="shopLabel(currentShop)" @update:open="catModal.open = $event">
      <div class="flex flex-col gap-4">
        <p class="text-sm text-ink-muted">{{ $t('shop_products.categories_hint') }}</p>
        <ul v-if="categories.length" class="flex flex-col divide-y divide-line rounded-lg border border-line">
          <li v-for="c in categories" :key="c.categoryId" class="flex items-center gap-2 px-3 py-2">
            <template v-if="catEdit.id === c.categoryId">
              <input v-model.trim="catEdit.nameLo" maxlength="60" lang="lo" class="input-field flex-1" :placeholder="$t('shop_products.name_lo')" @keydown.enter.prevent="saveCategoryEdit">
              <input v-model.trim="catEdit.nameEn" maxlength="60" lang="en" class="input-field flex-1" :placeholder="$t('shop_products.name_en')" @keydown.enter.prevent="saveCategoryEdit">
              <button type="button" class="btn-primary text-xs px-2.5 py-1" :disabled="!catEdit.nameLo || catBusy" @click="saveCategoryEdit">{{ $t('common.save') }}</button>
              <button type="button" class="btn-secondary text-xs px-2.5 py-1" @click="catEdit.id = 0">{{ $t('common.cancel') }}</button>
            </template>
            <template v-else>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold">{{ c.nameLo }}<span v-if="c.nameEn" class="ml-2 text-xs font-normal text-ink-muted">{{ c.nameEn }}</span></p>
                <p class="text-[11px] text-ink-subtle">{{ $t('shop_products.product_count', { count: c.productCount ?? 0 }) }}</p>
              </div>
              <IconButton icon="edit" size="sm" :label="$t('common.edit')" @click="startCategoryEdit(c)" />
              <IconButton icon="delete" size="sm" :label="$t('common.delete')" @click="askDeleteCategory(c)" />
            </template>
          </li>
        </ul>
        <p v-else class="text-sm text-ink-subtle">{{ $t('shop_products.no_categories') }}</p>

        <form class="flex flex-wrap items-end gap-2 pt-3 border-t border-line" @submit.prevent="addCategory">
          <FormField :label="$t('shop_products.new_category')" for="pc-new-lo" class="flex-1 min-w-[10rem]">
            <input id="pc-new-lo" v-model.trim="catNew.nameLo" required maxlength="60" lang="lo" class="input-field" :placeholder="$t('shop_products.category_example')">
          </FormField>
          <FormField :label="$t('shop_products.name_en')" for="pc-new-en" class="flex-1 min-w-[10rem]">
            <input id="pc-new-en" v-model.trim="catNew.nameEn" maxlength="60" lang="en" class="input-field">
          </FormField>
          <button type="submit" class="btn-primary" :disabled="!catNew.nameLo || catBusy">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
            {{ $t('shop_products.add_category') }}
          </button>
        </form>
        <p v-if="catError" role="alert" class="text-sm text-danger">{{ catError }}</p>
      </div>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { financeRepository, type PosShop, type ShopCategory, type ShopProduct } from '../../../infrastructure/api/FinanceRepository';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';
import { getErrorMessage } from '../../../utils/errors';

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const f = useFormat();
const dialog = useDialog();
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
const currentShop = computed(() => shops.value.find((s) => s.shopId === shopId.value) ?? null);
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return products.value.filter((p) =>
    (category.value === 'all' || (category.value === 'none' ? !p.categoryId : p.categoryId === category.value))
    && (!q || p.nameLo.toLowerCase().includes(q) || (p.nameEn ?? '').toLowerCase().includes(q)));
});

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
const onPhoto = (e: Event) => { photoFile.value = (e.target as HTMLInputElement).files?.[0] ?? null; };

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
    let product = modal.product
      ? await financeRepository.updateShopProduct(modal.product.productId, payload)
      : await financeRepository.createShopProduct(payload);
    if (photoFile.value) product = await financeRepository.uploadShopProductPhoto(product.productId, photoFile.value, staffShopId.value);
    modal.open = false;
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
    onConfirm: async () => {
      await financeRepository.deleteShopProduct(p.productId, staffShopId.value);
      await load();
    },
  });
}

// ── Categories ──
const catModal = reactive({ open: false });
const catNew = reactive({ nameLo: '', nameEn: '' });
const catEdit = reactive({ id: 0, nameLo: '', nameEn: '' });
const catBusy = ref(false);
const catError = ref('');

async function addCategory() {
  catBusy.value = true;
  catError.value = '';
  try {
    await financeRepository.createShopCategory({ nameLo: catNew.nameLo, nameEn: catNew.nameEn || null, sortOrder: categories.value.length + 1, shopId: staffShopId.value });
    Object.assign(catNew, { nameLo: '', nameEn: '' });
    await load();
  } catch (err) {
    catError.value = getErrorMessage(err);
  } finally {
    catBusy.value = false;
  }
}
function startCategoryEdit(c: ShopCategory) {
  Object.assign(catEdit, { id: c.categoryId, nameLo: c.nameLo, nameEn: c.nameEn ?? '' });
}
async function saveCategoryEdit() {
  if (!catEdit.nameLo) return;
  catBusy.value = true;
  catError.value = '';
  try {
    await financeRepository.updateShopCategory(catEdit.id, { nameLo: catEdit.nameLo, nameEn: catEdit.nameEn || null, shopId: staffShopId.value });
    catEdit.id = 0;
    await load();
  } catch (err) {
    catError.value = getErrorMessage(err);
  } finally {
    catBusy.value = false;
  }
}
function askDeleteCategory(c: ShopCategory) {
  dialog.confirm({
    message: t('shop_products.delete_category_confirm', { name: c.nameLo, count: c.productCount ?? 0 }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    onConfirm: async () => {
      await financeRepository.deleteShopCategory(c.categoryId, staffShopId.value);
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
  if ((lockedShopId.value || shops.value.length === 1) && first) shopId.value = first.shopId;
  await load();
});
</script>
