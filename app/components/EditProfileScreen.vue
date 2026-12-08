<template>
  <!-- Profile → edit: everything the user may change about themselves, in one form.
       Only what changed is sent. Work and bank details stay with the school office. -->
  <section class="mx-auto w-full max-w-md lg:max-w-3xl">
    <LoadingSpinner v-if="loading" class="py-16" />
    <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <p v-if="error" role="alert" class="rounded-xl border border-danger-line bg-danger-soft px-3 py-2.5 text-sm text-danger">{{ error }}</p>

      <!-- General -->
      <div class="panel">
        <h3 class="px-4 py-3 text-sm font-semibold text-ink border-b border-line">{{ $t('profile.general') }}</h3>
        <div class="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
          <FormField :label="$t('profile.name_lo')" required for="pf-name-lo">
            <input id="pf-name-lo" v-model="form.fullNameLo" type="text" required maxlength="150" autocomplete="name" class="input-field h-[38px]">
          </FormField>
          <FormField :label="$t('profile.name_en')" required for="pf-name-en">
            <input id="pf-name-en" v-model="form.fullNameEn" type="text" required maxlength="150" autocomplete="off" class="input-field h-[38px]">
          </FormField>
          <FormField v-if="isTeacher" :label="$t('profile.gender')" for="pf-gender">
            <AppSelect id="pf-gender" v-model="form.gender" class="input-field h-[38px]">
              <option value="">{{ $t('profile.choose_gender') }}</option>
              <option value="male">{{ $t('gender.male') }}</option>
              <option value="female">{{ $t('gender.female') }}</option>
              <option value="other">{{ $t('gender.other') }}</option>
            </AppSelect>
          </FormField>
          <FormField v-if="isParent" :label="$t('parents.occupation')" for="pf-occupation">
            <input id="pf-occupation" v-model="form.occupation" type="text" maxlength="150" class="input-field h-[38px]" :placeholder="$t('parents.ph_occupation')">
          </FormField>
        </div>
      </div>

      <!-- Contact -->
      <div class="panel">
        <h3 class="px-4 py-3 text-sm font-semibold text-ink border-b border-line">{{ $t('profile.contact') }}</h3>
        <div class="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
          <FormField :label="$t('common.phone')" :required="isParent" for="pf-phone">
            <PhoneInput id="pf-phone" v-model="form.phoneNumber" :required="isParent" class="[&_input]:h-[36px]" />
          </FormField>
          <FormField :label="$t('profile.email')" for="pf-email">
            <input id="pf-email" v-model="form.email" type="email" inputmode="email" maxlength="150" autocomplete="email" class="input-field h-[38px]">
          </FormField>
          <FormField v-if="isParent" :label="$t('parents.emergency_contact')" for="pf-emergency">
            <PhoneInput id="pf-emergency" v-model="form.emergencyContact" class="[&_input]:h-[36px]" />
          </FormField>
        </div>
        <!-- Only when a login name (phone/email) changes -->
        <div v-if="loginChanged" class="mx-4 mb-4 rounded-lg border border-line bg-surface-2 p-3 space-y-3">
          <p class="text-xs leading-relaxed text-ink-muted">{{ $t('profile.login_note') }}</p>
          <FormField :label="$t('password.current')" required for="pf-password">
            <div class="relative lg:max-w-sm">
              <input id="pf-password" v-model="form.currentPassword" :type="show ? 'text' : 'password'" required autocomplete="current-password" class="input-field h-[38px] pr-11">
              <button
                type="button"
                class="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-r text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                :aria-label="show ? $t('auth.hide_password') : $t('auth.show_password')"
                :aria-pressed="show"
                @click="show = !show"
              >
                <svg aria-hidden="true" class="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                  <path v-if="!show" stroke-linecap="round" stroke-linejoin="round" d="M2.04 12.32a1 1 0 010-.64C3.42 7.51 7.36 4.5 12 4.5c4.64 0 8.57 3.01 9.96 7.18.07.2.07.43 0 .64C20.58 16.49 16.64 19.5 12 19.5c-4.64 0-8.57-3.01-9.96-7.18zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path v-else stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.22A10.48 10.48 0 001.93 12C3.23 16.34 7.24 19.5 12 19.5c.99 0 1.95-.14 2.86-.39M6.23 6.23A10.45 10.45 0 0112 4.5c4.76 0 8.77 3.16 10.07 7.5a10.52 10.52 0 01-4.29 5.77M6.23 6.23L3 3m3.23 3.23l3.65 3.65m7.89 7.89L21 21m-3.23-3.23l-3.65-3.65m0 0a3 3 0 10-4.24-4.24m4.24 4.24L9.88 9.88" />
                </svg>
              </button>
            </div>
          </FormField>
        </div>
      </div>

      <!-- Address -->
      <div class="panel">
        <h3 class="px-4 py-3 text-sm font-semibold text-ink border-b border-line">{{ $t('profile.address') }}</h3>
        <div class="grid grid-cols-2 gap-3 p-4 lg:gap-4">
          <FormField :label="$t('profile.province')" for="pf-province">
            <AppSelect id="pf-province" v-model.number="form.provinceId" class="input-field h-[38px]" @change="form.districtId = 0">
              <option :value="0">{{ $t('profile.choose_province') }}</option>
              <option v-for="p in provinces" :key="p.provinceId" :value="p.provinceId">{{ placeName(p) }}</option>
            </AppSelect>
          </FormField>
          <FormField :label="$t('profile.district')" for="pf-district">
            <AppSelect id="pf-district" v-model.number="form.districtId" class="input-field h-[38px]" :disabled="!form.provinceId">
              <option :value="0">{{ form.provinceId ? $t('profile.choose_district') : $t('profile.choose_province_first') }}</option>
              <option v-for="d in districtsOf(form.provinceId)" :key="d.districtId" :value="d.districtId">{{ placeName(d) }}</option>
            </AppSelect>
          </FormField>
        </div>
        <div class="grid grid-cols-3 gap-3 px-4 pb-4 lg:gap-4">
          <FormField :label="$t('profile.village')" for="pf-village">
            <input id="pf-village" v-model="form.village" type="text" maxlength="100" class="input-field h-[38px]">
          </FormField>
          <FormField :label="$t('profile.unit_label')" for="pf-unit">
            <input id="pf-unit" v-model="form.unit" type="text" maxlength="50" class="input-field h-[38px]">
          </FormField>
          <FormField :label="$t('profile.house_no')" for="pf-address">
            <input id="pf-address" v-model="form.address" type="text" maxlength="255" class="input-field h-[38px]">
          </FormField>
        </div>
      </div>

      <p v-if="isTeacher" class="px-1 text-xs text-ink-subtle">{{ $t('profile.office_note_teacher') }}</p>

      <div class="grid grid-cols-2 gap-3 lg:flex lg:justify-end">
        <button type="button" class="btn-secondary h-[38px] lg:min-w-32" :disabled="saving" @click="goBack">
          <svg aria-hidden="true" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" class="btn-primary h-[38px] lg:min-w-32" :disabled="saving || !dirty || (loginChanged && !form.currentPassword)">
          <svg v-if="saving" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25" /><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
          <svg v-else aria-hidden="true" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../application/stores/auth';
import { authRepository, type ParentDetails, type TeacherDetails } from '../infrastructure/api/AuthRepository';
import FormField from './FormField.vue';
import PhoneInput from './PhoneInput.vue';
import AppSelect from './AppSelect.vue';
import LoadingSpinner from './LoadingSpinner.vue';

const props = defineProps<{ back: string }>();

const { t } = useI18n();
const toast = useToast();
const router = useRouter();
const authStore = useAuthStore();
const { provinces, load: loadProvinces, name: placeName, districtsOf } = useProvinces();

const isParent = computed(() => authStore.portal === 'parent');
const isTeacher = computed(() => authStore.portal === 'teacher');

const FIELDS = ['fullNameLo', 'fullNameEn', 'phoneNumber', 'email', 'gender', 'occupation', 'emergencyContact', 'provinceId', 'districtId', 'village', 'unit', 'address'] as const;
type Field = typeof FIELDS[number];
type FormValues = Record<Exclude<Field, 'provinceId' | 'districtId'>, string> & { provinceId: number; districtId: number };

const blank = (): FormValues => ({
  fullNameLo: '', fullNameEn: '', phoneNumber: '', email: '', gender: '', occupation: '', emergencyContact: '',
  provinceId: 0, districtId: 0, village: '', unit: '', address: '',
});
// What is saved now, to tell what the user changed.
let saved: FormValues = blank();
const form = reactive({ ...blank(), currentPassword: '' });
const loading = ref(true);
const show = ref(false);
const saving = ref(false);
const error = ref('');

onMounted(async () => {
  try {
    const [mine] = await Promise.all([authRepository.getMyDetails(), loadProvinces()]);
    const u = authStore.user;
    const d = (mine.details ?? {}) as Partial<TeacherDetails & ParentDetails>;
    saved = {
      fullNameLo: u?.fullNameLo ?? '', fullNameEn: u?.fullNameEn ?? '', phoneNumber: u?.phoneNumber ?? '', email: u?.email ?? '',
      gender: d.gender ?? '', occupation: d.occupation ?? '', emergencyContact: d.emergencyContact ?? '',
      provinceId: d.provinceId ?? 0, districtId: d.districtId ?? 0, village: d.village ?? '', unit: d.unit ?? '', address: d.address ?? '',
    };
    Object.assign(form, saved);
  } catch (err) {
    error.value = getErrorMessage(err, t('common.error_occurred'));
  } finally {
    loading.value = false;
  }
});

const valueOf = (key: Field) => {
  const v = form[key];
  return typeof v === 'string' ? (key === 'email' ? v.trim().toLowerCase() : v.trim()) : v;
};
const changed = (key: Field) => valueOf(key) !== (key === 'email' ? saved.email.toLowerCase() : saved[key]);
const loginChanged = computed(() => changed('phoneNumber') || changed('email'));
const dirty = computed(() => FIELDS.some(changed));

// Back to the profile it was opened from, else that portal's profile.
const goBack = () => (window.history.state?.back ? router.back() : navigateTo(props.back));

const PHONE = /^\+856 20 \d{4} \d{4}$/;

async function submit() {
  if (!valueOf('fullNameLo') || !valueOf('fullNameEn')) { error.value = t('profile.err_name_required'); return; }
  if (form.phoneNumber && !PHONE.test(form.phoneNumber)) { error.value = t('profile.err_phone_format'); return; }
  if (isParent.value && !form.phoneNumber) { error.value = t('profile.err_phone_required'); return; }
  if (form.emergencyContact && !PHONE.test(form.emergencyContact)) { error.value = t('profile.err_phone_format'); return; }
  const email = valueOf('email') as string;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { error.value = t('profile.err_email_format'); return; }
  if (!form.phoneNumber && !email) { error.value = t('profile.err_login_required'); return; }

  // Only what changed; an emptied field is sent as null (cleared).
  const changes: Record<string, unknown> = {};
  for (const key of FIELDS) {
    if (!changed(key)) continue;
    const v = valueOf(key);
    changes[key] = v === '' || v === 0 ? null : v;
  }
  if (loginChanged.value) changes.currentPassword = form.currentPassword;

  saving.value = true;
  error.value = '';
  try {
    const updated = await authRepository.updateMe(changes);
    if (authStore.user) {
      authStore.user = {
        ...authStore.user,
        fullNameLo: updated.fullNameLo,
        fullNameEn: updated.fullNameEn,
        phoneNumber: updated.phoneNumber,
        email: updated.email,
      };
    }
    toast.success(t('profile.saved'));
    goBack();
  } catch (err) {
    error.value = passwordErrorMessage(err, t);
  } finally {
    saving.value = false;
  }
}
</script>
