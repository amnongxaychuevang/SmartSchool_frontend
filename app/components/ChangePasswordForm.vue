<template>
  <!-- The change-password fields: inside the dialog on computers, as its own screen in the app -->
  <form class="space-y-4" novalidate @submit.prevent="submit">
    <p v-if="error" role="alert" class="rounded-xl border border-danger-line bg-danger-soft px-3 py-2.5 text-sm text-danger">{{ error }}</p>

    <FormField :label="$t('password.current')" required for="cp-current">
      <div class="relative">
        <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" :d="LOCK" /></svg>
        <input id="cp-current" v-model="form.current" :type="show ? 'text' : 'password'" required autocomplete="current-password" class="input-field h-[38px] pl-10 pr-11">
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

    <div>
      <div class="flex items-baseline justify-between gap-3 mb-1.5">
        <label for="cp-new" class="block text-sm font-semibold">{{ $t('password.new') }}<span class="ml-0.5 text-danger" aria-hidden="true">*</span></label>
        <span class="text-xs text-ink-subtle">{{ $t('password.min_length') }}</span>
      </div>
      <div class="relative">
        <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" :d="LOCK" /></svg>
        <input id="cp-new" v-model="form.next" :type="show ? 'text' : 'password'" required minlength="6" autocomplete="new-password" class="input-field h-[38px] pl-10">
      </div>
    </div>

    <FormField :label="$t('password.confirm')" required for="cp-confirm">
      <div class="relative">
        <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" :d="LOCK" /></svg>
        <input id="cp-confirm" v-model="form.confirm" :type="show ? 'text' : 'password'" required autocomplete="new-password" class="input-field h-[38px] pl-10">
      </div>
    </FormField>

    <div class="grid gap-3 pt-2" :class="cancelable ? 'grid-cols-2' : ''">
      <button v-if="cancelable" type="button" class="btn-secondary h-[38px]" :disabled="saving" @click="emit('cancel')">{{ $t('common.cancel') }}</button>
      <button type="submit" class="btn-primary h-[38px] shadow-[0_10px_24px_-12px_rgb(var(--primary)/0.65)]" :disabled="saving || !form.current || !form.next">
        <svg v-if="saving" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25" /><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
        <svg v-else aria-hidden="true" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ saving ? $t('common.saving') : $t('password.change_btn') }}
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { authRepository } from '../infrastructure/api/AuthRepository';

withDefaults(defineProps<{ cancelable?: boolean }>(), { cancelable: false });
const emit = defineEmits<{ done: []; cancel: [] }>();

const LOCK = 'M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z';

const { t } = useI18n();
const toast = useToast();
const form = reactive({ current: '', next: '', confirm: '' });
const saving = ref(false);
const error = ref('');
// One switch shows or hides all three fields.
const show = ref(false);

const submit = async () => {
  if (form.next.length < 6) { error.value = t('password.min_length'); return; }
  if (form.next !== form.confirm) { error.value = t('password.mismatch'); return; }
  saving.value = true;
  error.value = '';
  try {
    await authRepository.changePassword(form.current, form.next);
    toast.success(t('password.changed'));
    emit('done');
  } catch (err) {
    error.value = passwordErrorMessage(err, t);
  } finally {
    saving.value = false;
  }
};
</script>
