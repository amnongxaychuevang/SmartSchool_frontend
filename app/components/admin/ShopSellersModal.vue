<template>
  <AppModal :open="open" :title="$t('shop_sellers.title')" :subtitle="shopName" @update:open="$emit('update:open', $event)">
    <form id="shop-sellers-form" class="flex flex-col gap-3" @submit.prevent="save">
      <p class="text-sm text-ink-muted">{{ $t('shop_sellers.hint') }}</p>

      <LoadingSpinner v-if="loading" />
      <p v-else-if="!sellers.length" class="rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm text-ink-muted">
        {{ $t('shop_sellers.none') }}
      </p>
      <ul v-else class="flex flex-col gap-2 max-h-[50vh] overflow-y-auto">
        <li v-for="u in sellers" :key="u.userId">
          <label
            class="flex items-center gap-3 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors"
            :class="selected.has(u.userId) ? 'border-primary bg-primary-soft' : 'border-line hover:bg-surface-2'"
          >
            <input type="checkbox" class="h-4 w-4 accent-primary" :checked="selected.has(u.userId)" @change="toggle(u.userId)">
            <div class="min-w-0 flex-1">
              <p class="text-sm font-semibold truncate">{{ pick(u.fullNameLo, u.fullNameEn) }}</p>
              <p class="text-xs text-ink-muted truncate">
                {{ pick(u.role.nameLo, u.role.nameEn) }}<template v-if="u.phoneNumber || u.email"> · {{ u.phoneNumber || u.email }}</template>
              </p>
              <p v-if="u.otherShop" class="text-[11px] text-warning mt-0.5">
                {{ $t('shop_sellers.other_shop', { shop: pick(u.otherShop.shopNameLo, u.otherShop.shopNameEn) }) }}
              </p>
              <p v-if="!u.isActive" class="text-[11px] text-danger mt-0.5">{{ $t('shop_sellers.inactive') }}</p>
            </div>
          </label>
        </li>
      </ul>
      <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
    </form>
    <template #footer>
      <button type="button" class="btn-secondary" :disabled="saving" @click="$emit('update:open', false)">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        {{ $t('common.cancel') }}
      </button>
      <button type="submit" form="shop-sellers-form" class="btn-primary" :disabled="saving || loading">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ saving ? $t('common.saving') : $t('common.save') }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Shop } from '../../domain/models/Finance';
import { financeRepository, type ShopSeller } from '../../infrastructure/api/FinanceRepository';
import { getErrorMessage } from '../../utils/errors';
import LoadingSpinner from '../LoadingSpinner.vue';

const props = defineProps<{ open: boolean; shop: Shop | null }>();
const emit = defineEmits<{ 'update:open': [open: boolean] }>();

const { locale } = useI18n();
const dialog = useDialog();
const { t } = useI18n();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) ?? '';
const shopName = computed(() => (props.shop ? pick(props.shop.shopNameLo, props.shop.shopNameEn) : ''));

const sellers = ref<ShopSeller[]>([]);
const selected = ref(new Set<number>());
const loading = ref(false);
const saving = ref(false);
const error = ref('');

function toggle(userId: number) {
  const next = new Set(selected.value);
  if (next.has(userId)) next.delete(userId);
  else next.add(userId);
  selected.value = next;
}

watch(() => [props.open, props.shop?.shopId], async ([open]) => {
  if (!open || !props.shop) return;
  loading.value = true;
  error.value = '';
  sellers.value = [];
  try {
    sellers.value = await financeRepository.getShopSellers(props.shop.shopId);
    selected.value = new Set(sellers.value.filter((u) => u.assigned).map((u) => u.userId));
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
}, { immediate: true });

async function save() {
  if (!props.shop) return;
  saving.value = true;
  error.value = '';
  try {
    await financeRepository.setShopSellers(props.shop.shopId, [...selected.value]);
    emit('update:open', false);
    dialog.success(t('shop_sellers.saved'));
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    saving.value = false;
  }
}
</script>
