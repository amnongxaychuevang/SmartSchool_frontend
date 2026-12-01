<template>
  <AppModal :open="open" :title="$t('password.change_title')" size="sm" @update:open="emit('update:open', $event)">
    <form id="change-password-form" class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <FormField class="flex flex-col gap-1.5" :label="$t('password.current')" required for="cp-current">
        <input id="cp-current" v-model="form.current" type="password" required autocomplete="current-password" class="input-field">
      </FormField>
      <div class="flex flex-col gap-1.5">
        <label for="cp-new" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('password.new') }}</label>
        <input id="cp-new" v-model="form.next" type="password" required minlength="6" autocomplete="new-password" class="input-field">
        <p class="text-xs text-ink-subtle">{{ $t('password.min_length') }}</p>
      </div>
      <FormField class="flex flex-col gap-1.5" :label="$t('password.confirm')" required for="cp-confirm">
        <input id="cp-confirm" v-model="form.confirm" type="password" required autocomplete="new-password" class="input-field">
      </FormField>
      <p v-if="error" role="alert" class="rounded border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">{{ error }}</p>
    </form>
    <template #footer>
      <button type="button" class="btn-secondary" :disabled="saving" @click="emit('update:open', false)"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
      <button type="submit" form="change-password-form" class="btn-primary" :disabled="saving || !form.current || !form.next">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ saving ? $t('common.saving') : $t('password.change_btn') }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import AppModal from './AppModal.vue';
import { authRepository } from '../infrastructure/api/AuthRepository';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>();

const { t } = useI18n();
const dialog = useDialog();
const form = reactive({ current: '', next: '', confirm: '' });
const saving = ref(false);
const error = ref('');

watch(() => props.open, (open) => {
  if (open) Object.assign(form, { current: '', next: '', confirm: '' });
  error.value = '';
});

const submit = async () => {
  if (form.next.length < 6) { error.value = t('password.min_length'); return; }
  if (form.next !== form.confirm) { error.value = t('password.mismatch'); return; }
  saving.value = true;
  error.value = '';
  try {
    await authRepository.changePassword(form.current, form.next);
    emit('update:open', false);
    dialog.success(t('password.changed'));
  } catch (err) {
    error.value = passwordErrorMessage(err, t);
  } finally {
    saving.value = false;
  }
};
</script>
