<template>
  <AppModal :open="isOpen" :title="shopId ? $t('shops_admin.edit') : $t('shops_admin.add')" size="lg" @update:open="isOpen = $event">
    <form id="shop-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3" @submit.prevent="handleSubmit">
      <FormField :label="$t('shops_admin.name_lo')" required for="sh-name-lo">
        <input id="sh-name-lo" v-model.trim="form.shopNameLo" required maxlength="100" lang="lo" class="input-field">
      </FormField>
      <FormField :label="$t('shops_admin.name_en')" required for="sh-name-en">
        <input id="sh-name-en" v-model.trim="form.shopNameEn" required maxlength="100" lang="en" class="input-field">
      </FormField>

      <FormField :label="$t('shops_admin.location_lo')" for="sh-loc-lo">
        <input id="sh-loc-lo" v-model.trim="form.locationLo" maxlength="100" lang="lo" class="input-field">
      </FormField>
      <FormField :label="$t('shops_admin.location_en')" for="sh-loc-en">
        <input id="sh-loc-en" v-model.trim="form.locationEn" maxlength="100" lang="en" class="input-field">
      </FormField>

      <FormField :label="$t('shops_admin.description_lo')" for="sh-desc-lo">
        <input id="sh-desc-lo" v-model.trim="form.descriptionLo" lang="lo" class="input-field">
      </FormField>
      <FormField :label="$t('shops_admin.description_en')" for="sh-desc-en">
        <input id="sh-desc-en" v-model.trim="form.descriptionEn" lang="en" class="input-field">
      </FormField>

      <!-- Vendor & Rental Section -->
      <div class="sm:col-span-2 pt-1 mt-1">
        <h4 class="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400 mb-2 flex items-center gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          {{ $t('shops_admin.vendor_rental_section') }}
        </h4>
      </div>

      <!-- The tenant sells at the shop: their shopkeeper account (login for the point of sale) -->
      <fieldset class="sm:col-span-2 flex flex-col gap-3">
        <legend class="text-sm font-semibold mb-1">{{ $t('shop_seller.label') }}</legend>
        <div class="flex flex-wrap gap-2" role="radiogroup">
          <label
            v-for="m in sellerModes"
            :key="m"
            class="flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors"
            :class="seller.mode === m ? 'border-primary bg-primary-soft text-primary-ink font-semibold' : 'border-line hover:bg-surface-2'"
          >
            <input v-model="seller.mode" type="radio" name="sh-seller-mode" :value="m" class="sr-only">
            {{ $t(`shop_seller.mode_${m}`) }}
          </label>
        </div>

        <p v-if="legacyTenant" class="rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-xs text-warning">
          {{ $t('shop_seller.legacy', { name: legacyTenant }) }}
        </p>

        <template v-if="seller.mode === 'existing'">
          <FormField :label="$t('shop_seller.account')" required for="sh-seller-user">
            <AppSelect id="sh-seller-user" v-model.number="seller.userId" class="input-field" required>
              <option :value="0" disabled>{{ optionsLoading ? $t('common.loading') : $t('shop_seller.choose') }}</option>
              <option v-for="u in sellerOptions" :key="u.userId" :value="u.userId">
                {{ pick(u.fullNameLo, u.fullNameEn) }}{{ u.phoneNumber ? ` · ${u.phoneNumber}` : '' }}
              </option>
            </AppSelect>
          </FormField>
          <p v-if="!optionsLoading && !sellerOptions.length" class="text-xs text-ink-muted">{{ $t('shop_seller.no_free') }}</p>
        </template>

        <div v-else-if="seller.mode === 'new'" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField :label="$t('shop_seller.name_lo')" required for="sh-seller-name-lo">
            <input id="sh-seller-name-lo" v-model.trim="seller.fullNameLo" required maxlength="150" lang="lo" class="input-field">
          </FormField>
          <FormField :label="$t('shop_seller.name_en')" required for="sh-seller-name-en">
            <input id="sh-seller-name-en" v-model.trim="seller.fullNameEn" required maxlength="150" lang="en" class="input-field">
          </FormField>
          <FormField :label="$t('shop_seller.phone')" required for="sh-seller-phone">
            <input id="sh-seller-phone" v-model.trim="seller.phoneNumber" required type="tel" class="input-field tnum" placeholder="020 XXXX XXXX">
          </FormField>
          <FormField :label="$t('shop_seller.password')" required for="sh-seller-password">
            <input id="sh-seller-password" v-model="seller.password" required type="password" minlength="6" maxlength="100" autocomplete="new-password" class="input-field">
          </FormField>
          <p class="sm:col-span-2 text-xs text-ink-subtle">{{ $t('shop_seller.new_hint') }}</p>
        </div>

        <p v-else class="text-xs text-ink-muted">{{ $t('shop_seller.none_hint') }}</p>
      </fieldset>

      <FormField :label="$t('shops_admin.rental_type')" for="sh-rental-type">
        <AppSelect id="sh-rental-type" v-model="form.rentalBillingType" class="input-field">
          <option value="none">{{ $t('shops_admin.rental_type_none') }}</option>
          <option value="annual">{{ $t('shops_admin.rental_type_annual') }}</option>
          <option value="monthly">{{ $t('shops_admin.rental_type_monthly') }}</option>
          <option value="installment">{{ $t('shops_admin.rental_type_installment') }}</option>
        </AppSelect>
      </FormField>

      <FormField v-slot="{ id }" :label="`${$t('shops_admin.rental_amount')} (LAK)`">
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-subtle select-none">₭</span>
          <input
            :id="id"
            v-model="displayRentalAmount"
            type="text"
            inputmode="numeric"
            :placeholder="form.rentalBillingType === 'none' ? '—' : '0'"
            :disabled="form.rentalBillingType === 'none'"
            class="input-field pl-7 tnum font-semibold"
          >
        </div>
      </FormField>

      <FormField class="sm:col-span-2" :label="$t('shops_admin.rental_notes')" for="sh-rental-notes">
        <input
          id="sh-rental-notes"
          v-model.trim="form.rentalNotes"
          :placeholder="$t('shops_admin.rental_notes_placeholder')"
          class="input-field"
        >
      </FormField>

      <label class="sm:col-span-2 flex items-center gap-2 text-xs font-medium mt-0.5">
        <input v-model="form.isActive" type="checkbox" class="h-4 w-4 rounded border-line-strong">
        {{ $t('shops_admin.active') }}
      </label>
      <p v-if="error" role="alert" class="sm:col-span-2 rounded border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger">{{ error }}</p>
    </form>
    <template #footer>
      <button type="button" class="btn-secondary" :disabled="saving" @click="isOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
      <button type="submit" form="shop-form" class="btn-primary" :disabled="saving"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ saving ? $t('common.saving') : $t('common.save') }}</button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppModal from '../AppModal.vue';
import type { Shop, ShopSellerAccount, ShopSellerChoice } from '../../domain/models/Finance';
import { useFinanceStore } from '../../application/stores/finance';
import { financeRepository } from '../../infrastructure/api/FinanceRepository';
import { useAuthStore } from '../../application/stores/auth';
import { hasPermission } from '../layout/adminNav';
import { getErrorMessage } from '../../utils/errors';

const props = defineProps<{
  open: boolean;
  shop: Shop | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
}>();

const { t, locale } = useI18n();
const financeStore = useFinanceStore();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) ?? '';

// ── Seller (the tenant's shopkeeper account) ──
// Opening an account also needs users.manage (checked by the server too).
const authStore = useAuthStore();
const canCreateAccount = computed(() => hasPermission(authStore.permissions, 'users.manage'));
const sellerModes = computed(() => (canCreateAccount.value ? ['none', 'existing', 'new'] : ['none', 'existing']) as ('none' | 'existing' | 'new')[]);
const seller = reactive({ mode: 'none' as 'none' | 'existing' | 'new', userId: 0, fullNameLo: '', fullNameEn: '', phoneNumber: '', password: '' });
const sellerOptions = ref<ShopSellerAccount[]>([]);
const optionsLoading = ref(false);
// A tenant typed in before accounts existed (name only, no login yet).
const legacyTenant = computed(() => {
  const s = props.shop;
  return s && !s.sellers?.length && s.vendorName ? s.vendorName : '';
});

async function loadSellerOptions() {
  optionsLoading.value = true;
  try {
    sellerOptions.value = await financeRepository.getShopSellerOptions(props.shop?.shopId);
  } catch {
    sellerOptions.value = [];
  } finally {
    optionsLoading.value = false;
  }
}

function resetSeller() {
  const s = props.shop;
  const current = s?.sellers?.[0];
  Object.assign(seller, { mode: 'none', userId: 0, fullNameLo: '', fullNameEn: '', phoneNumber: '', password: '' });
  if (current) Object.assign(seller, { mode: 'existing', userId: current.userId });
  else if (s?.vendorName && canCreateAccount.value) {
    // Offer to open the account for the tenant already typed in.
    Object.assign(seller, { mode: 'new', fullNameLo: s.vendorName, fullNameEn: s.vendorName, phoneNumber: s.vendorPhone ?? '' });
  }
}

function sellerPayload(): ShopSellerChoice {
  if (seller.mode === 'existing') return { mode: 'existing', userId: seller.userId };
  if (seller.mode === 'new') {
    return { mode: 'new', fullNameLo: seller.fullNameLo, fullNameEn: seller.fullNameEn, phoneNumber: seller.phoneNumber, password: seller.password };
  }
  return { mode: 'none' };
}

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val)
});

const emptyForm = () => ({
  shopNameEn: '',
  shopNameLo: '',
  locationEn: '',
  locationLo: '',
  descriptionEn: '',
  descriptionLo: '',
  rentalBillingType: 'none',
  rentalAmount: null as number | null,
  rentalNotes: '',
  isActive: true,
});

const form = reactive(emptyForm());
const shopId = computed(() => props.shop?.shopId || null);
const saving = ref(false);
const error = ref('');

const displayRentalAmount = computed({
  get: () => {
    if (form.rentalAmount === null || form.rentalAmount === undefined) return '';
    return Number(form.rentalAmount).toLocaleString('en-US');
  },
  set: (val: string) => {
    const cleaned = val.replace(/\D/g, '');
    form.rentalAmount = cleaned ? Number(cleaned) : null;
  },
});

watch(() => props.open, (newVal) => {
  if (newVal) {
    saving.value = false;
    error.value = '';
    if (props.shop) {
      const s = props.shop;
      Object.assign(form, {
        shopNameEn: s.shopNameEn,
        shopNameLo: s.shopNameLo,
        locationEn: s.locationEn ?? '',
        locationLo: s.locationLo ?? '',
        descriptionEn: s.descriptionEn ?? '',
        descriptionLo: s.descriptionLo ?? '',
        rentalBillingType: s.rentalBillingType ?? 'none',
        rentalAmount: s.rentalAmount !== undefined && s.rentalAmount !== null ? Number(s.rentalAmount) : null,
        rentalNotes: s.rentalNotes ?? '',
        isActive: s.isActive,
      });
    } else {
      Object.assign(form, emptyForm());
    }
    resetSeller();
    loadSellerOptions();
  }
});

async function handleSubmit() {
  if (seller.mode === 'existing' && !seller.userId) {
    error.value = t('shop_seller.choose');
    return;
  }
  saving.value = true;
  error.value = '';
  try {
    const payload = {
      ...form,
      rentalAmount: form.rentalBillingType === 'none' ? null : (form.rentalAmount !== null ? Number(form.rentalAmount) : 0),
      seller: sellerPayload(),
    };

    if (shopId.value) {
      await financeStore.updateShop(shopId.value, payload);
    } else {
      await financeStore.createShop(payload);
    }
    isOpen.value = false;
    // The list shows the seller's name and phone, refreshed from the server.
    financeStore.fetchShops();
  } catch (err) {
    error.value = getErrorMessage(err, t('common.error'));
  } finally {
    saving.value = false;
  }
}
</script>
