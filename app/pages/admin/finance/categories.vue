<template>
  <div class="flex flex-col gap-5">
    <!-- Shop (fixed for a seller) + add -->
    <div class="flex flex-wrap items-end gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('shop_products.search_category')" />
      <div v-if="lockedShopId" class="flex flex-col gap-1">
        <p class="input-field flex items-center gap-2 font-semibold bg-surface-2 min-w-[14rem]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          {{ shopLabel(shops.find((s) => s.shopId === lockedShopId)) }}
        </p>
      </div>
      <div v-else class="relative min-w-[16rem]">
        <AppSelect id="pc-shop" v-model.number="shopId" class="input-field" :class="{ 'pr-16': shopId }" :aria-label="$t('pos.select_shop')" @change="load">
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
      <div class="flex-1" />
      <button v-if="canEdit" type="button" class="btn-primary" :disabled="!shopId" @click="openCreate">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('shop_products.add_category') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="!shopsLoaded || (loading && !categories.length)" />
      <EmptyState v-else-if="!shops.length" :title="$t('shop_products.no_shops')" :description="$t('shop_products.no_shops_desc')" icon="building" size="sm">
        <template v-if="canManageShops" #action>
          <NuxtLink to="/admin/finance/shops" class="btn-primary">{{ $t('shop_products.go_to_shops') }}</NuxtLink>
        </template>
      </EmptyState>
      <EmptyState v-else-if="!shopId" :title="$t('shop_products.pick_shop_first')" size="sm" />
      <EmptyState v-else-if="!categories.length" :title="$t('shop_products.no_categories')" size="sm" />
      <EmptyState v-else-if="!filtered.length" :title="$t('common.no_results')" size="sm" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('shop_products.name_lo') }}</th>
              <th>{{ $t('shop_products.name_en') }}</th>
              <th class="text-right">{{ $t('shop_products.products') }}</th>
              <th v-if="canEdit && !searching" class="text-center">{{ $t('shop_products.order') }}</th>
              <th v-if="canEdit" class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(c, i) in paged" :key="c.categoryId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ offset + i + 1 }}</td>
              <td class="text-sm font-semibold">{{ c.nameLo }}</td>
              <td class="text-sm text-ink-muted">{{ c.nameEn || '—' }}</td>
              <td class="text-right tnum text-sm">{{ c.productCount ?? 0 }}</td>
              <td v-if="canEdit && !searching" class="text-center whitespace-nowrap">
                <div class="inline-flex gap-1">
                  <button type="button" class="w-7 h-7 rounded border border-line hover:bg-surface-2 disabled:opacity-30" :disabled="offset + i === 0 || moving" :aria-label="$t('shop_products.move_up')" :title="$t('shop_products.move_up')" @click="move(offset + i, -1)">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" /></svg>
                  </button>
                  <button type="button" class="w-7 h-7 rounded border border-line hover:bg-surface-2 disabled:opacity-30" :disabled="offset + i === categories.length - 1 || moving" :aria-label="$t('shop_products.move_down')" :title="$t('shop_products.move_down')" @click="move(offset + i, 1)">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                </div>
              </td>
              <td v-if="canEdit" class="text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openEdit(c)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="askDelete(c)" />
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

    <!-- Add / rename -->
    <AppModal :open="modal.open" :title="modal.category ? $t('shop_products.edit_category') : $t('shop_products.add_category')" @update:open="modal.open = $event">
      <form id="category-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3" @submit.prevent="save">
        <FormField :label="$t('shop_products.name_lo')" required for="pc-name-lo">
          <input id="pc-name-lo" v-model.trim="form.nameLo" required maxlength="60" lang="lo" class="input-field" :placeholder="$t('shop_products.category_example')">
        </FormField>
        <FormField :label="$t('shop_products.name_en')" for="pc-name-en">
          <input id="pc-name-en" v-model.trim="form.nameEn" maxlength="60" lang="en" class="input-field">
        </FormField>
        <p v-if="modal.error" role="alert" class="sm:col-span-2 text-sm text-danger">{{ modal.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="modal.saving" @click="modal.open = false">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" form="category-form" class="btn-primary" :disabled="modal.saving || !form.nameLo">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ modal.saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue';
import { financeRepository, type PosShop, type ShopCategory } from '../../../infrastructure/api/FinanceRepository';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';
import { getErrorMessage } from '../../../utils/errors';

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
const dialog = useDialog();
const toast = useToast();
useHead({ title: () => t('shop_products.categories_title') });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const shopLabel = (s: PosShop | null | undefined) => (s ? pick(s.shopNameLo, s.shopNameEn) : '');

// ── Shop: a seller's own (locked); staff pick one ──
const authStore = useAuthStore();
const shops = ref<PosShop[]>([]);
const shopId = ref(0);
const lockedShopId = ref<number | null>(null);
const canEdit = computed(() => !!lockedShopId.value || hasPermission(authStore.permissions, 'finance.shops_manage'));
const canManageShops = computed(() => hasPermission(authStore.permissions, 'finance.view'));
const shopsLoaded = ref(false);
const staffShopId = computed(() => (lockedShopId.value ? undefined : shopId.value || undefined));

// ── Categories, in the order the point of sale shows them ──
const categories = ref<ShopCategory[]>([]);
const loading = ref(false);
const moving = ref(false);
// Pages; the order buttons work on the position in the whole list.
const page = ref(1);
const pageSize = ref(15);
const offset = computed(() => (page.value - 1) * pageSize.value);
// Search narrows the list here (a shop's categories all load at once). The order
// buttons are hidden meanwhile: they move a category within the whole list.
const search = ref('');
const searching = computed(() => !!search.value.trim());
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return categories.value;
  return categories.value.filter((c) => c.nameLo.toLowerCase().includes(q) || (c.nameEn || '').toLowerCase().includes(q));
});
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)));
const paged = computed(() => filtered.value.slice(offset.value, offset.value + pageSize.value));
watch(shopId, () => { page.value = 1; });
watch(search, () => { page.value = 1; });
watch(totalPages, (n) => { if (page.value > n) page.value = n; });

/** Back to no shop chosen. */
function clearShop() {
  shopId.value = 0;
  categories.value = [];
}

async function load() {
  if (!shopId.value) return;
  loading.value = true;
  try {
    categories.value = await financeRepository.getShopCategories(staffShopId.value);
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    loading.value = false;
  }
}

/** Moves a category up or down, then saves 1..n as the order (only the ones that changed). */
async function move(index: number, delta: -1 | 1) {
  const list = [...categories.value];
  const [item] = list.splice(index, 1);
  list.splice(index + delta, 0, item!);
  categories.value = list;
  moving.value = true;
  try {
    await Promise.all(list.map((c, i) => (c.sortOrder === i + 1
      ? null
      : financeRepository.updateShopCategory(c.categoryId, { sortOrder: i + 1, shopId: staffShopId.value }))));
    list.forEach((c, i) => { c.sortOrder = i + 1; });
  } catch (err) {
    dialog.error(getErrorMessage(err));
    await load();
  } finally {
    moving.value = false;
  }
}

// ── Add / rename ──
const modal = reactive({ open: false, saving: false, error: '', category: null as ShopCategory | null });
const form = reactive({ nameLo: '', nameEn: '' });
function openCreate() {
  Object.assign(form, { nameLo: '', nameEn: '' });
  Object.assign(modal, { open: true, saving: false, error: '', category: null });
}
function openEdit(c: ShopCategory) {
  Object.assign(form, { nameLo: c.nameLo, nameEn: c.nameEn ?? '' });
  Object.assign(modal, { open: true, saving: false, error: '', category: c });
}
async function save() {
  modal.saving = true;
  modal.error = '';
  try {
    const payload = { nameLo: form.nameLo, nameEn: form.nameEn || null, shopId: staffShopId.value };
    if (modal.category) await financeRepository.updateShopCategory(modal.category.categoryId, payload);
    else await financeRepository.createShopCategory({ ...payload, sortOrder: categories.value.length + 1 });
    modal.open = false;
    toast.success(t(modal.category ? 'toast.updated' : 'toast.created', { name: t('entity.shop_category') }));
    await load();
  } catch (err) {
    modal.error = getErrorMessage(err);
  } finally {
    modal.saving = false;
  }
}

function askDelete(c: ShopCategory) {
  dialog.confirm({
    message: t('shop_products.delete_category_confirm', { name: c.nameLo, count: c.productCount ?? 0 }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    successMessage: t('toast.deleted', { name: t('entity.shop_category') }),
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
    try {
      const res = await financeRepository.getShops({ limit: 200 });
      shops.value = (res.shops || []).filter((s) => s.isActive).map((s) => ({ shopId: s.shopId, shopNameEn: s.shopNameEn, shopNameLo: s.shopNameLo, locationEn: s.locationEn, locationLo: s.locationLo }));
    } catch (err) {
      dialog.error(getErrorMessage(err));
    }
  }
  shopsLoaded.value = true;
  const first = shops.value[0];
  const fromLink = Number(useRoute().query.shopId);
  if (!lockedShopId.value && shops.value.some((s) => s.shopId === fromLink)) shopId.value = fromLink;
  else if ((lockedShopId.value || shops.value.length === 1) && first) shopId.value = first.shopId;
  await load();
});
</script>
