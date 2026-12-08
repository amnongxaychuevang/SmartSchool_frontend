<template>
  <!-- Phones/tablets: a compact month (dots per event type) above the list; tapping a day lists that day.
       Computers: the month grid with event chips, and the list beside it.
       Admin (editable): computers click a day to add; phones use the add button for the picked day. -->
  <div class="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
    <!-- ============ MONTH ============ -->
    <section class="panel overflow-hidden">
      <header class="px-3 lg:px-4 py-2.5 flex items-center gap-2 border-b border-line">
        <button type="button" class="cal-nav" :aria-label="$t('calendar.prev')" @click="shiftMonth(-1)">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <h2 class="flex-1 text-center text-base lg:text-lg font-bold text-ink tnum">{{ monthTitle }}</h2>
        <button type="button" class="cal-nav" :aria-label="$t('calendar.next')" @click="shiftMonth(1)">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
        </button>
        <button
          v-if="month !== today.slice(0, 7) || selectedDay"
          type="button"
          class="h-8 px-3 rounded-full bg-primary-soft text-primary-ink text-xs font-semibold hover:bg-primary hover:text-white transition-colors"
          @click="goToday"
        >{{ $t('calendar.today') }}</button>
      </header>

      <div class="grid grid-cols-7 border-b border-line bg-surface-2">
        <div v-for="d in WEEK" :key="d" class="py-2 text-[11px] font-bold text-center" :class="d === 0 || d === 6 ? 'text-ink-subtle' : 'text-ink-muted'">
          {{ $t(`week_schedule.short_${d}`) }}
        </div>
      </div>

      <p v-if="error" role="alert" class="m-3 rounded-lg border border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ error }}</p>

      <!-- Phones: number + dots -->
      <div v-if="isApp" class="grid grid-cols-7 p-1.5 gap-y-1">
        <button
          v-for="cell in cells"
          :key="cell.ymd"
          type="button"
          class="flex flex-col items-center gap-1 py-1 rounded-lg transition-colors"
          :class="[cell.ymd === selectedDay ? 'bg-primary-soft' : 'hover:bg-surface-2', !cell.inMonth ? 'opacity-40' : '']"
          :aria-pressed="cell.ymd === selectedDay"
          :aria-label="formatDay(cell.ymd)"
          @click="pickDay(cell.ymd)"
        >
          <span
            class="h-8 w-8 grid place-items-center rounded-full text-sm tnum"
            :class="cell.ymd === today
              ? 'bg-primary text-white font-bold'
              : closedOn(cell.ymd) ? 'text-danger font-bold' : 'text-ink font-medium'"
          >{{ cell.day }}</span>
          <span class="h-1.5 flex items-center gap-0.5" aria-hidden="true">
            <span v-for="type in typesOn(cell.ymd)" :key="type" :class="['h-1.5 w-1.5 rounded-full', `dot-${type}`]" />
          </span>
        </button>
      </div>

      <!-- Computers: cells with event chips -->
      <div v-else class="grid grid-cols-7">
        <div
          v-for="cell in cells"
          :key="cell.ymd"
          :class="['day-cell', { 'other-month': !cell.inMonth, closed: closedOn(cell.ymd), picked: cell.ymd === selectedDay }]"
          @click="editable ? openNew(cell.ymd) : pickDay(cell.ymd)"
        >
          <span :class="['day-no', { today: cell.ymd === today }]">{{ cell.day }}</span>
          <button
            v-for="e in eventsOn(cell.ymd).slice(0, 3)"
            :key="e.eventId"
            type="button"
            :class="['chip', `type-${e.type}`]"
            :title="title(e)"
            @click.stop="openEvent(e)"
          >{{ title(e) }}</button>
          <span v-if="eventsOn(cell.ymd).length > 3" class="text-[11px] text-ink-subtle px-1">+{{ eventsOn(cell.ymd).length - 3 }}</span>
        </div>
      </div>

      <!-- Legend -->
      <div class="px-3 lg:px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line">
        <span v-for="type in TYPES" :key="type" class="flex items-center gap-1.5 text-[11px] text-ink-muted">
          <span :class="['h-2 w-2 rounded-full', `dot-${type}`]" aria-hidden="true" />{{ $t(`calendar.types.${type}`) }}
        </span>
      </div>
    </section>

    <!-- ============ LIST ============ -->
    <section class="flex flex-col gap-2.5">
      <!-- Heading: "this month · n events" on phones only; on computers the row is kept just
           for a picked day (its date + "whole month") or the admin's add button. -->
      <div class="flex items-center justify-between gap-2 px-0.5 min-h-8" :class="!selectedDay && !editable ? 'lg:hidden' : ''">
        <h3 class="text-base font-bold text-ink" :class="!selectedDay ? 'lg:hidden' : ''">{{ selectedDay ? formatDay(selectedDay) : $t('calendar.this_month') }}</h3>
        <div class="flex items-center gap-2 ml-auto">
          <button
            v-if="selectedDay"
            type="button"
            class="h-8 px-3 rounded-full border border-line text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors"
            @click="selectedDay = null"
          >{{ $t('calendar.whole_month') }}</button>
          <span v-else class="text-xs text-ink-muted tnum lg:hidden">{{ $t('calendar.n_events', { n: listed.length }) }}</span>
          <button v-if="editable" type="button" class="btn-primary !min-h-8 !px-3 text-xs" @click="openNew(selectedDay || today)">+ {{ $t('calendar.add') }}</button>
        </div>
      </div>

      <LoadingSpinner v-if="loading" class="py-10" />
      <div v-else-if="!listed.length" class="panel">
        <EmptyState icon="calendar" :title="selectedDay ? $t('calendar.empty_day') : $t('calendar.empty')" />
      </div>
      <ul v-else class="flex flex-col gap-2.5">
        <li v-for="e in listed" :key="e.eventId">
          <button
            type="button"
            class="w-full text-left panel p-3 flex items-start gap-3 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]"
            @click="openEvent(e)"
          >
            <!-- Weekday block, tinted by type (the date itself is on the line beside it) -->
            <span :class="['w-14 h-11 shrink-0 rounded-lg grid place-items-center text-sm font-bold whitespace-nowrap', `type-${e.type}`]">
              {{ $t(`week_schedule.short_${weekdayOf(startOf(e))}`) }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-start justify-between gap-2">
                <span class="min-w-0">
                  <span class="block font-semibold text-[15px] text-ink leading-snug">{{ title(e) }}</span>
                  <span class="block text-xs text-ink-muted tnum mt-0.5">{{ rangeText(e) }}</span>
                </span>
                <!-- Type and "school closed" sit at the right, like the state marks on the schedule -->
                <span class="shrink-0 flex flex-col items-end gap-1">
                  <span :class="['chip-static', `type-${e.type}`]">{{ $t(`calendar.types.${e.type}`) }}</span>
                  <span v-if="e.schoolClosed" class="badge-danger whitespace-nowrap">{{ $t('calendar.closed') }}</span>
                </span>
              </span>
              <span v-if="description(e)" class="block text-sm text-ink-muted mt-1.5 line-clamp-2">{{ description(e) }}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>

    <!-- View (read-only portals) -->
    <AppModal v-if="!editable" :open="!!viewing" :title="viewing ? title(viewing) : ''" :subtitle="viewing ? rangeText(viewing) : ''" size="sm" @update:open="viewing = null">
      <div v-if="viewing" class="flex flex-col gap-3">
        <div class="flex flex-wrap gap-2">
          <span :class="['chip-static', `type-${viewing.type}`]">{{ $t(`calendar.types.${viewing.type}`) }}</span>
          <span v-if="viewing.schoolClosed" class="badge-danger">{{ $t('calendar.closed') }}</span>
        </div>
        <p v-if="description(viewing)" class="text-sm whitespace-pre-line">{{ description(viewing) }}</p>
      </div>
    </AppModal>

    <!-- Add / edit (admin) -->
    <AppModal v-if="editable" v-model:open="form.open" :title="form.eventId ? $t('calendar.edit') : $t('calendar.add')" size="md">
      <form id="event-form" class="grid grid-cols-1 sm:grid-cols-2 gap-4" @submit.prevent="save">
        <FormField class="flex flex-col gap-1.5" :label="$t('calendar.title_lo')" required for="ev-title-lo">
          <input id="ev-title-lo" v-model.trim="form.titleLo" required maxlength="150" class="input-field">
        </FormField>
        <FormField class="flex flex-col gap-1.5" :label="$t('calendar.title_en')" required for="ev-title-en">
          <input id="ev-title-en" v-model.trim="form.titleEn" required maxlength="150" class="input-field">
        </FormField>
        <FormField class="flex flex-col gap-1.5" :label="$t('calendar.type')" for="ev-type">
          <AppSelect id="ev-type" v-model="form.type" class="input-field" @change="form.schoolClosed = form.type === 'holiday'">
            <option v-for="type in TYPES" :key="type" :value="type">{{ $t(`calendar.types.${type}`) }}</option>
          </AppSelect>
        </FormField>
        <label class="flex items-start gap-3 cursor-pointer sm:pt-6">
          <input v-model="form.schoolClosed" type="checkbox" class="mt-0.5 h-4 w-4 accent-primary">
          <span class="text-sm">{{ $t('calendar.school_closed') }}<span class="block text-xs text-ink-subtle">{{ $t('calendar.school_closed_hint') }}</span></span>
        </label>
        <FormField class="flex flex-col gap-1.5" :label="$t('calendar.start')" required for="ev-start">
          <DateInput id="ev-start" v-model="form.startDate" required class="tnum" @change="keepEndAfterStart" />
        </FormField>
        <FormField class="flex flex-col gap-1.5" :label="$t('calendar.end')" required for="ev-end">
          <DateInput id="ev-end" v-model="form.endDate" required :min="form.startDate" class="tnum" />
        </FormField>
        <div class="flex flex-col gap-1.5">
          <label for="ev-desc-lo" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('calendar.description_lo') }}</label>
          <textarea id="ev-desc-lo" v-model.trim="form.descriptionLo" rows="3" maxlength="2000" class="input-field" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="ev-desc-en" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('calendar.description_en') }}</label>
          <textarea id="ev-desc-en" v-model.trim="form.descriptionEn" rows="3" maxlength="2000" class="input-field" />
        </div>
        <p v-if="form.error" role="alert" class="sm:col-span-2 text-sm text-danger">{{ form.error }}</p>
      </form>
      <template #footer>
        <button v-if="form.eventId" type="button" class="btn-danger mr-auto" :disabled="form.saving" @click="remove">{{ $t('common.delete') }}</button>
        <button type="button" class="btn-secondary" :disabled="form.saving" @click="form.open = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="event-form" class="btn-primary" :disabled="form.saving"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ form.saving ? $t('common.saving') : $t('settings.save') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import AppModal from './AppModal.vue';
import LoadingSpinner from './LoadingSpinner.vue';
import { calendarRepository, type SchoolEvent, type SchoolEventType } from '../infrastructure/api/CalendarRepository';
import { schoolToday } from '../utils/schoolDate';
import { useAppMode } from '../composables/useAppMode';

const props = withDefaults(defineProps<{ editable?: boolean }>(), { editable: false });

const { t, locale } = useI18n();
const dialog = useDialog();
const toast = useToast();

const isApp = useAppMode();
const TYPES: SchoolEventType[] = ['holiday', 'exam', 'activity', 'meeting', 'other'];
const today = schoolToday();

// Dates are handled as "YYYY-MM-DD" on the school calendar, computed in UTC so no device time zone shifts them.
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const utc = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00Z`);
const addDays = (s: string, n: number) => ymd(new Date(utc(s).getTime() + n * 86400000));

const month = ref(today.slice(0, 7)); // "YYYY-MM"
const events = ref<SchoolEvent[]>([]);
const loading = ref(false);
const error = ref('');

// Month and weekday names come from the translations, not Intl: browsers without
// Lao locale data would print English on the client while the server printed Lao.
const monthName = (m: number) => t(`calendar.month_${m}`);
const monthTitle = computed(() => `${monthName(Number(month.value.slice(5)))} ${month.value.slice(0, 4)}`);
const formatDay = (day: string) => `${Number(day.slice(8))} ${monthName(Number(day.slice(5, 7)))} ${day.slice(0, 4)}`;
// Monday first, as on a school timetable (0 is Sunday).
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const weekdayOf = (day: string) => utc(day).getUTCDay();

/** The weeks that hold the month (4–6), starting on a Monday. */
const cells = computed(() => {
  const first = `${month.value}-01`;
  const lead = (utc(first).getUTCDay() + 6) % 7;
  const start = addDays(first, -lead);
  const [y, m] = month.value.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => {
    const d = addDays(start, i);
    return { ymd: d, day: Number(d.slice(8)), inMonth: d.startsWith(month.value) };
  });
});
const gridFrom = computed(() => cells.value[0]!.ymd);
const gridTo = computed(() => cells.value[cells.value.length - 1]!.ymd);

const startOf = (e: SchoolEvent) => e.startDate.slice(0, 10);
const endOf = (e: SchoolEvent) => e.endDate.slice(0, 10);
const eventsOn = (day: string) => events.value.filter((e) => startOf(e) <= day && endOf(e) >= day);
const closedOn = (day: string) => eventsOn(day).some((e) => e.schoolClosed);
// The event types on a day, once each, in legend order (the phone's dots).
const typesOn = (day: string) => TYPES.filter((type) => eventsOn(day).some((e) => e.type === type));
const monthEvents = computed(() => {
  const from = `${month.value}-01`;
  const to = addDays(ymd(new Date(Date.UTC(Number(month.value.slice(0, 4)), Number(month.value.slice(5)), 1))), -1);
  return events.value.filter((e) => startOf(e) <= to && endOf(e) >= from);
});

// A picked day narrows the list to that day; none = the whole month.
const selectedDay = ref<string | null>(null);
const listed = computed(() => (selectedDay.value ? eventsOn(selectedDay.value) : monthEvents.value)
  .slice().sort((a, b) => startOf(a).localeCompare(startOf(b))));
function pickDay(day: string) {
  selectedDay.value = selectedDay.value === day ? null : day;
  // A day of the next or previous month opens that month.
  if (!day.startsWith(month.value)) {
    month.value = day.slice(0, 7);
    load();
  }
}

const title = (e: SchoolEvent) => (locale.value === 'lo' ? e.titleLo : e.titleEn) || e.titleLo || e.titleEn;
const description = (e: SchoolEvent) => (locale.value === 'lo' ? e.descriptionLo : e.descriptionEn) || e.descriptionLo || e.descriptionEn || '';
const rangeText = (e: SchoolEvent) => (startOf(e) === endOf(e) ? formatDay(startOf(e)) : `${formatDay(startOf(e))} – ${formatDay(endOf(e))}`);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    events.value = await calendarRepository.list(gridFrom.value, gridTo.value);
  } catch (err) {
    error.value = getErrorMessage(err, t('common.error'));
  } finally {
    loading.value = false;
  }
}
onMounted(load);

const shiftMonth = (n: number) => {
  const d = utc(`${month.value}-01`);
  month.value = ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1))).slice(0, 7);
  selectedDay.value = null;
  load();
};
const goToday = () => {
  const reload = month.value !== today.slice(0, 7);
  month.value = today.slice(0, 7);
  selectedDay.value = isApp.value ? today : null;
  if (reload) load();
};

// ── Viewing / editing ──
const viewing = ref<SchoolEvent | null>(null);
const form = reactive({
  open: false, saving: false, error: '', eventId: null as number | null,
  titleLo: '', titleEn: '', type: 'activity' as SchoolEventType, schoolClosed: false,
  startDate: today, endDate: today, descriptionLo: '', descriptionEn: '',
});

const openNew = (day: string) => {
  Object.assign(form, {
    open: true, saving: false, error: '', eventId: null, titleLo: '', titleEn: '', type: 'activity', schoolClosed: false,
    startDate: day, endDate: day, descriptionLo: '', descriptionEn: '',
  });
};
const openEvent = (e: SchoolEvent) => {
  if (!props.editable) {
    viewing.value = e;
    return;
  }
  Object.assign(form, {
    open: true, saving: false, error: '', eventId: e.eventId, titleLo: e.titleLo, titleEn: e.titleEn, type: e.type,
    schoolClosed: e.schoolClosed, startDate: startOf(e), endDate: endOf(e),
    descriptionLo: e.descriptionLo ?? '', descriptionEn: e.descriptionEn ?? '',
  });
};
const keepEndAfterStart = () => {
  if (form.endDate < form.startDate) form.endDate = form.startDate;
};

async function save() {
  form.saving = true;
  form.error = '';
  try {
    await calendarRepository.save(form.eventId, {
      titleLo: form.titleLo, titleEn: form.titleEn, type: form.type, schoolClosed: form.schoolClosed,
      startDate: form.startDate, endDate: form.endDate,
      descriptionLo: form.descriptionLo || null, descriptionEn: form.descriptionEn || null,
    });
    form.open = false;
    toast.success(t(form.eventId ? 'toast.updated' : 'toast.created', { name: t('entity.event') }));
    await load();
  } catch (err) {
    form.error = getErrorMessage(err, t('common.error'));
  } finally {
    form.saving = false;
  }
}

async function remove() {
  const eventId = form.eventId;
  if (!eventId) return;
  form.open = false;
  const ok = await dialog.confirm({
    title: t('calendar.delete_title'),
    message: t('calendar.delete_msg', { title: form.titleLo || form.titleEn }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    successMessage: t('toast.deleted', { name: t('entity.event') }),
    onConfirm: () => calendarRepository.remove(eventId),
  });
  if (ok) await load();
}
</script>

<style scoped>
.day-cell {
  min-height: 4.5rem;
  padding: 0.25rem 0.375rem;
  display: flex;
  flex-direction: column;
  gap: 0.1875rem;
  border-right: 1px solid rgb(var(--line));
  border-bottom: 1px solid rgb(var(--line));
}
.day-cell:nth-child(7n) { border-right: 0; }
.day-cell.other-month { background-color: rgb(var(--surface-2) / 0.6); }
.day-cell.other-month .day-no { color: rgb(var(--ink-subtle)); }
.day-cell.closed { background-color: rgb(var(--danger-soft) / 0.6); }
.day-cell.picked { box-shadow: inset 0 0 0 2px rgb(var(--primary)); }
.day-cell { cursor: pointer; }
.day-cell:hover { background-color: rgb(var(--surface-2)); }
.cal-nav {
  height: 2rem;
  width: 2rem;
  display: grid;
  place-items: center;
  border-radius: 9999px;
  color: rgb(var(--ink-muted));
  transition: background-color 150ms, color 150ms;
}
.cal-nav:hover { background-color: rgb(var(--surface-2)); color: rgb(var(--ink)); }
.day-no {
  font-size: 0.7rem;
  font-weight: 600;
  width: 1.375rem;
  height: 1.375rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
}
.day-no.today { background-color: rgb(var(--primary)); color: white; }
.chip, .chip-static {
  display: block;
  max-width: 100%;
  padding: 0.0625rem 0.375rem;
  border-radius: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.chip-static { display: inline-block; }
/* One colour per type, from the theme tokens so dark mode follows. */
.type-holiday { background-color: rgb(var(--danger-soft)); color: rgb(var(--danger)); }
.type-exam { background-color: rgb(var(--warning-soft)); color: rgb(var(--warning)); }
.type-activity { background-color: rgb(var(--primary-soft)); color: rgb(var(--primary-ink)); }
.type-meeting { background-color: rgb(var(--success-soft)); color: rgb(var(--success)); }
.type-other { background-color: rgb(var(--surface-2)); color: rgb(var(--ink-muted)); border: 1px solid rgb(var(--line)); }
.dot-holiday { background-color: rgb(var(--danger)); }
.dot-exam { background-color: rgb(var(--warning)); }
.dot-activity { background-color: rgb(var(--primary)); }
.dot-meeting { background-color: rgb(var(--success)); }
.dot-other { background-color: rgb(var(--ink-subtle)); }
</style>
