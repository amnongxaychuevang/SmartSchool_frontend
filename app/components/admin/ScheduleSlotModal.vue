<template>
    <AppModal :open="isOpen" :title="scheduleId ? $t('schedule_admin.edit_slot') : $t('schedule_admin.add_slot')" @update:open="isOpen = $event">
      <form id="schedule-slot-form" class="flex flex-col gap-4" @submit.prevent="save">
        <div v-if="error" role="alert" class="text-sm text-danger bg-danger-soft border border-danger-line rounded px-4 py-2.5">{{ error }}</div>
        
        <label class="field">
          <span>{{ $t('schedule_admin.subject') }} *</span>
          <AppSelect v-model.number="form.classSubjectId" required class="input-field">
            <option :value="0" disabled>—</option>
            <option v-for="cs in classSubjects" :key="cs.id" :value="cs.id">
              {{ nameOf(cs.subject, 'subjectName') }}{{ cs.teacher ? ` — ${nameOf(cs.teacher, 'fullName')}` : '' }}
            </option>
          </AppSelect>
        </label>
        
        <div class="grid grid-cols-2 gap-3">
          <label class="field">
            <span>{{ $t('schedule_admin.day') }} *</span>
            <AppSelect v-model.number="form.dayOfWeek" class="input-field">
              <option v-for="d in WEEK_DAYS" :key="d" :value="d">{{ dayName(d) }}</option>
            </AppSelect>
          </label>
          <label class="field">
            <span>{{ $t('schedule_admin.room') }}</span>
            <input v-model="form.roomNumber" maxlength="50" class="input-field" placeholder="101" >
          </label>
        </div>
        
        <div class="grid grid-cols-2 gap-3">
          <label class="field"><span>{{ $t('schedule_admin.start') }} *</span><input v-model="form.startTime" required type="time" class="input-field" ></label>
          <label class="field"><span>{{ $t('schedule_admin.end') }} *</span><input v-model="form.endTime" required type="time" class="input-field" ></label>
        </div>
      </form>
      <template #footer>
        <button v-if="scheduleId" type="button" class="btn-ghost text-danger hover:bg-danger-soft mr-auto" @click="remove">{{ $t('common.delete') }}</button>
        <button type="button" class="btn-secondary" @click="isOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="schedule-slot-form" :disabled="saving" class="btn-primary">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { academicsRepository, type ClassSubject, type ScheduleSlot } from '../../infrastructure/api/AcademicsRepository';

const props = defineProps<{
  open: boolean;
  slotData: ScheduleSlot | null;
  classSubjects: ClassSubject[];
}>();

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
  (e: 'saved'): void;
}>();

const { t, locale } = useI18n();
const dialog = useDialog();
const toast = useToast();

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val)
});

const WEEK_DAYS = [1, 2, 3, 4, 5];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_LO = ['ອາທິດ', 'ຈັນ', 'ອັງຄານ', 'ພຸດ', 'ພະຫັດ', 'ສຸກ', 'ເສົາ'];
const dayName = (d: number) => (locale.value === 'lo' ? DAYS_LO[d] : DAYS_EN[d]) ?? String(d);

const nameOf = (obj: object, base: string) => {
  const o = obj as Record<string, string | undefined>;
  return (locale.value === 'lo' ? o[`${base}Lo`] : o[`${base}En`]) || o[`${base}En`] || '';
};

const hhmm = (iso: string) => iso.slice(11, 16);
const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message || (err instanceof Error && err.message) || fallback;

const scheduleId = ref<number | null>(null);
const saving = ref(false);
const error = ref('');

const form = reactive({
  classSubjectId: 0,
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '09:00',
  roomNumber: ''
});

watch(() => props.open, (newVal) => {
  if (newVal) {
    scheduleId.value = props.slotData?.scheduleId ?? null;
    if (props.slotData) {
      form.classSubjectId = props.slotData.classSubjectId;
      form.dayOfWeek = props.slotData.dayOfWeek;
      form.startTime = hhmm(props.slotData.startTime);
      form.endTime = hhmm(props.slotData.endTime);
      form.roomNumber = props.slotData.roomNumber ?? '';
    } else {
      form.classSubjectId = 0;
      form.dayOfWeek = 1;
      form.startTime = '08:00';
      form.endTime = '09:00';
      form.roomNumber = '';
    }
    error.value = '';
  }
});

const save = async () => {
  saving.value = true;
  error.value = '';
  try {
    await academicsRepository.saveSchedule(scheduleId.value, { ...form, roomNumber: form.roomNumber || null });
    isOpen.value = false;
    emit('saved');
    toast.success(t(scheduleId.value ? 'toast.updated' : 'toast.created', { name: t('entity.schedule') }));
  } catch (err) {
    error.value = errorMessage(err, 'Failed to save');
  } finally {
    saving.value = false;
  }
};

const remove = async () => {
  if (!scheduleId.value || !(await dialog.confirm({ message: t('schedule_admin.delete_slot_confirm'), tone: 'danger', confirmLabel: t('common.delete') }))) return;
  try {
    await academicsRepository.deleteSchedule(scheduleId.value);
    isOpen.value = false;
    emit('saved');
    toast.success(t('toast.deleted', { name: t('entity.schedule') }));
  } catch (err) {
    error.value = errorMessage(err, 'Failed to delete');
  }
};
</script>

<style scoped lang="postcss">
.field {
  @apply flex flex-col gap-1.5;
}
.field > span {
  @apply text-xs font-semibold text-ink-muted uppercase tracking-wider;
}
</style>
