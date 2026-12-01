<template>
  <AppModal :open="open" :title="$t('shop_sellers.title')" :subtitle="shopName" @update:open="$emit('update:open', $event)">
    <!-- New seller account, bound to this shop -->
    <form v-if="creating" id="shop-seller-new-form" class="flex flex-col gap-4" @submit.prevent="createSeller">
      <p class="text-sm text-ink-muted">{{ $t('shop_sellers.new_hint') }}</p>
      <p v-if="!roles.length" class="rounded-lg border border-warning-line bg-warning-soft px-4 py-3 text-sm text-warning">{{ $t('shop_sellers.no_role') }}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField :label="$t('shop_sellers.name_lo')" required for="seller-name-lo">
          <input id="seller-name-lo" v-model.trim="form.fullNameLo" type="text" maxlength="150" required class="input-field">
        </FormField>
        <FormField :label="$t('shop_sellers.name_en')" required for="seller-name-en">
          <input id="seller-name-en" v-model.trim="form.fullNameEn" type="text" maxlength="150" required class="input-field">
        </FormField>
        <FormField :label="$t('shop_sellers.phone')" for="seller-phone">
          <input id="seller-phone" v-model.trim="form.phoneNumber" type="tel" class="input-field tnum" placeholder="020 XXXX XXXX">
        </FormField>
        <FormField :label="$t('shop_sellers.role')" required for="seller-role">
          <AppSelect id="seller-role" v-model.number="form.roleId" class="input-field" required>
            <option :value="0" disabled>{{ $t('shop_sellers.choose_role') }}</option>
            <option v-for="r in roles" :key="r.roleId" :value="r.roleId">{{ pick(r.nameLo, r.nameEn) }}</option>
          </AppSelect>
        </FormField>
        <FormField :label="$t('shop_sellers.password')" required for="seller-password" class="sm:col-span-2">
          <input id="seller-password" v-model="form.password" type="password" minlength="6" maxlength="100" required autocomplete="new-password" class="input-field">
        </FormField>
      </div>
      <p v-if="selectedRole && selectedRole.permissionCount > 1" class="text-xs text-warning">{{ $t('shop_sellers.role_more', { count: selectedRole.permissionCount }) }}</p>
      <p class="text-xs text-ink-subtle">{{ $t('shop_sellers.login_hint') }}</p>
      <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
    </form>

    <!-- Choose sellers -->
    <form v-else id="shop-sellers-form" class="flex flex-col gap-3" @submit.prevent="save">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <p class="text-sm text-ink-muted flex-1 min-w-[14rem]">{{ $t('shop_sellers.hint') }}</p>
        <button v-if="canCreate" type="button" class="btn-secondary text-xs shrink-0" :disabled="loading" @click="startCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
          {{ $t('shop_sellers.new') }}
        </button>
      </div>

      <LoadingSpinner v-if="loading" />
      <p v-else-if="!sellers.length" class="rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm text-ink-muted">
        {{ canCreate ? $t('shop_sellers.none_create') : $t('shop_sellers.none') }}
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
      <button type="button" class="btn-secondary" :disabled="saving" @click="creating ? (creating = false, error = '') : $emit('update:open', false)">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        {{ $t('common.cancel') }}
      </button>
      <button
        type="submit"
        :form="creating ? 'shop-seller-new-form' : 'shop-sellers-form'"
        class="btn-primary"
        :disabled="saving || loading || (creating && !roles.length)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ saving ? $t('common.saving') : creating ? $t('shop_sellers.create') : $t('common.save') }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Shop } from '../../domain/models/Finance';
import { financeRepository, type SellerRole, type ShopSeller } from '../../infrastructure/api/FinanceRepository';
import { useAuthStore } from '../../application/stores/auth';
import { hasPermission } from '../layout/adminNav';
import { getErrorMessage } from '../../utils/errors';
import LoadingSpinner from '../LoadingSpinner.vue';

const props = defineProps<{ open: boolean; shop: Shop | null }>();
const emit = defineEmits<{ 'update:open': [open: boolean] }>();

const { t, locale } = useI18n();
const dialog = useDialog();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) ?? '';
const shopName = computed(() => (props.shop ? pick(props.shop.shopNameLo, props.shop.shopNameEn) : ''));

// Opening an account also needs users.manage (the server checks it too).
const authStore = useAuthStore();
const canCreate = computed(() => hasPermission(authStore.permissions, 'users.manage'));

const sellers = ref<ShopSeller[]>([]);
const roles = ref<SellerRole[]>([]);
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
  creating.value = false;
  loading.value = true;
  error.value = '';
  sellers.value = [];
  try {
    const data = await financeRepository.getShopSellers(props.shop.shopId);
    sellers.value = data.sellers;
    roles.value = data.roles;
    selected.value = new Set(data.sellers.filter((u) => u.assigned).map((u) => u.userId));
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

// ── New seller account (prefilled from the shop's owner / tenant) ──
const creating = ref(false);
const form = reactive({ fullNameLo: '', fullNameEn: '', phoneNumber: '', roleId: 0, password: '' });
const selectedRole = computed(() => roles.value.find((r) => r.roleId === form.roleId) ?? null);

function startCreate() {
  const owner = props.shop?.vendorName?.trim() ?? '';
  Object.assign(form, {
    fullNameLo: owner,
    fullNameEn: owner,
    phoneNumber: props.shop?.vendorPhone?.trim() ?? '',
    // The usual case: one shop-seller role.
    roleId: roles.value.length === 1 ? roles.value[0]!.roleId : 0,
    password: '',
  });
  error.value = '';
  creating.value = true;
}

async function createSeller() {
  if (!props.shop || !form.roleId) return;
  saving.value = true;
  error.value = '';
  try {
    const res = await financeRepository.createShopSeller(props.shop.shopId, {
      fullNameLo: form.fullNameLo,
      fullNameEn: form.fullNameEn,
      ...(form.phoneNumber ? { phoneNumber: form.phoneNumber } : {}),
      roleId: form.roleId,
      password: form.password,
    });
    // Already bound on the server; keep any ticks made before.
    sellers.value = res.sellers;
    selected.value = new Set([...selected.value, res.user.userId]);
    creating.value = false;
    dialog.success(t('shop_sellers.created', { name: pick(form.fullNameLo, form.fullNameEn) }));
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    saving.value = false;
  }
}
</script>
