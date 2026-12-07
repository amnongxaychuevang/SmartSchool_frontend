<template>
      <AppModal :open="modelValue" :title="$t('classes.assign_subject')" @update:open="!$event && closeModal()">
        <form id="assign-subject-form" class="flex flex-col gap-4" @submit.prevent="create">
          
          <div v-if="error" class="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 flex items-start gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {{ error }}
          </div>
          
          <label class="field">
            <span>{{ $t('common.class') }} *</span>
            <AppSelect v-model.number="form.classId" required class="input-field">
              <option :value="0" disabled>{{ $t('classes.select_class') }}</option>
              <option v-for="c in termClasses" :key="c.classId" :value="c.classId">
                {{ className(c) }}
              </option>
            </AppSelect>
          </label>

          <label class="field">
            <span>{{ $t('classes.subject') }} *</span>
            <AppSelect v-model.number="form.subjectId" required class="input-field">
              <option :value="0" disabled>{{ $t('classes.select_subject') }}</option>
              <option v-for="s in subjects" :key="s.subjectId" :value="s.subjectId">
                {{ locale === 'lo' ? s.subjectNameLo : s.subjectNameEn }}
              </option>
            </AppSelect>
          </label>

          <label class="field">
            <span>{{ $t('classes.teacher') }}</span>
            <AppSelect v-model.number="form.teacherId" class="input-field">
              <option :value="0">{{ $t('classes.assign_later') }}</option>
              <option v-for="t in teachers" :key="t.userId" :value="t.userId">
                {{ personName(t) }}
              </option>
            </AppSelect>
          </label>
          
        </form>
        <template #footer>
          <button type="button" class="btn-secondary" :disabled="saving" @click="closeModal"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
          <button type="submit" form="assign-subject-form" :disabled="saving || !form.classId || !form.subjectId" class="btn-primary">
            <svg v-if="saving" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
            {{ saving ? $t('common.saving') : $t('common.save') }}
          </button>
        </template>
      </AppModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { academicsRepository } from '~/infrastructure/api/AcademicsRepository';

const props = defineProps<{
  modelValue: boolean;
  termId: number;
  initialClassId: number;
  termClasses: any[];
  subjects: any[];
  teachers: any[];
}>();

const emit = defineEmits(['update:modelValue', 'saved']);
const { t, locale } = useI18n();
const toast = useToast();

const saving = ref(false);
const error = ref('');
const form = ref({ classId: 0, subjectId: 0, teacherId: 0 });

const personName = (p?: any) => (p ? (locale.value === 'lo' ? p.fullNameLo : p.fullNameEn) || p.fullNameEn : '—');
const className = (c: any) => (locale.value === 'lo' ? c.classNameLo : c.classNameEn) || c.classNameEn;
const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message || (err instanceof Error && err.message) || fallback;

watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    form.value = { classId: props.initialClassId, subjectId: 0, teacherId: 0 };
    error.value = '';
  }
});

const closeModal = () => emit('update:modelValue', false);

const create = async () => {
  saving.value = true;
  error.value = '';
  try {
    await academicsRepository.createClassSubject({
      classId: form.value.classId,
      subjectId: form.value.subjectId,
      termId: props.termId,
      teacherId: form.value.teacherId || null,
    });
    closeModal();
    emit('saved');
    toast.success(t('toast.created', { name: t('entity.class_subject') }));
  } catch (err) {
    error.value = errorMessage(err, 'Failed to assign');
  } finally {
    saving.value = false;
  }
};
</script>

<style scoped lang="postcss">
.field {
  @apply flex flex-col gap-1.5;
}
.field span {
  @apply text-sm font-medium text-slate-700 dark:text-slate-300 ml-1;
}
</style>

