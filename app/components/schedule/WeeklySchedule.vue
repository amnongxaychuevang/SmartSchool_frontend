<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useAppMode } from '../../composables/useAppMode';
import { schoolClock } from '../../utils/schoolDate';
import type { ScheduleSlot } from '../../infrastructure/api/AcademicsRepository';
import LessonCard from './LessonCard.vue';

/**
 * A week of lessons, shared by the teacher's and the parent's schedule pages.
 * Phones/tablets: a day picker (today first) and that day's lessons as a timeline.
 * Computers: the whole week, one column per day, today highlighted.
 * Today's lessons are marked "now / next / done" on the school's clock.
 * With `editable` (the admin), a lesson is a button that emits `select`.
 */
const props = defineProps<{ slots: ScheduleSlot[]; audience: 'teacher' | 'student' | 'admin'; editable?: boolean }>();
const emit = defineEmits<{ select: [lesson: ScheduleSlot] }>();
// Counts and empty-day wording: a teacher's own week, or a class's week (parent, admin).
const wording = computed(() => (props.audience === 'teacher' ? 'teacher' : 'student'));

const isApp = useAppMode();

// The school's clock, refreshed each minute so "now / next" moves on by itself.
const clock = ref(schoolClock());
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => { timer = setInterval(() => { clock.value = schoolClock(); }, 60_000); });
onBeforeUnmount(() => clearInterval(timer));

const hhmm = (iso: string) => (iso ? iso.slice(11, 16) : '');

// Monday–Saturday always; Sunday only when something is scheduled on it.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const days = computed(() => DAY_ORDER
  .map((dow) => ({
    dow,
    slots: props.slots.filter((s) => s.dayOfWeek === dow).sort((a, b) => a.startTime.localeCompare(b.startTime)),
  }))
  .filter((d) => d.dow !== 0 || d.slots.length > 0));

// Today when it is in the week shown, otherwise the first day with lessons.
const selectedDow = ref<number | null>(null);
const defaultDow = computed(() => days.value.find((d) => d.dow === clock.value.dayOfWeek)?.dow
  ?? days.value.find((d) => d.slots.length)?.dow ?? 1);
const activeDow = computed(() => selectedDow.value ?? defaultDow.value);
const activeSlots = computed(() => days.value.find((d) => d.dow === activeDow.value)?.slots ?? []);

type LessonState = 'now' | 'next' | 'done' | null;
const todaySlots = computed(() => days.value.find((d) => d.dow === clock.value.dayOfWeek)?.slots ?? []);
const isOn = (s: ScheduleSlot) => hhmm(s.startTime) <= clock.value.time && clock.value.time < hhmm(s.endTime);
// "Next" only when no lesson is on right now.
const nextId = computed(() => (todaySlots.value.some(isOn)
  ? null
  : todaySlots.value.find((s) => hhmm(s.startTime) > clock.value.time)?.scheduleId ?? null));
function stateOf(s: ScheduleSlot): LessonState {
  if (s.dayOfWeek !== clock.value.dayOfWeek) return null;
  if (isOn(s)) return 'now';
  if (hhmm(s.endTime) <= clock.value.time) return 'done';
  return s.scheduleId === nextId.value ? 'next' : null;
}
</script>

<template>
  <!-- Phones/tablets -->
  <div v-if="isApp" class="flex flex-col gap-4">
    <div class="panel p-1.5 grid gap-1" :style="{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }" role="tablist">
      <button
        v-for="d in days"
        :key="d.dow"
        type="button"
        role="tab"
        :aria-selected="d.dow === activeDow"
        :aria-label="$t(`week_schedule.day_${d.dow}`)"
        class="relative flex flex-col items-center gap-0.5 rounded-lg py-2 transition-colors"
        :class="d.dow === activeDow
          ? 'bg-primary text-white shadow-sm'
          : d.dow === clock.dayOfWeek ? 'bg-primary-soft text-primary-ink' : 'text-ink-muted hover:bg-surface-2'"
        @click="selectedDow = d.dow"
      >
        <span class="text-xs font-medium leading-none whitespace-nowrap">{{ $t(`week_schedule.short_${d.dow}`) }}</span>
        <span class="text-base font-bold tnum leading-tight">{{ d.slots.length || '–' }}</span>
        <span
          v-if="d.dow === clock.dayOfWeek"
          class="absolute bottom-1 h-1 w-1 rounded-full"
          :class="d.dow === activeDow ? 'bg-white' : 'bg-primary'"
          aria-hidden="true"
        />
      </button>
    </div>

    <div class="flex items-baseline justify-between gap-3 px-0.5">
      <h2 class="text-base font-bold text-ink">
        {{ $t(`week_schedule.day_${activeDow}`) }}
        <span v-if="activeDow === clock.dayOfWeek" class="ml-1 text-xs font-semibold text-primary">· {{ $t('week_schedule.today') }}</span>
      </h2>
      <span class="text-xs text-ink-muted tnum">{{ $t(`week_schedule.periods_${wording}`, { n: activeSlots.length }) }}</span>
    </div>

    <div v-if="!activeSlots.length" class="panel">
      <EmptyState icon="calendar" :title="$t(`week_schedule.empty_day_${wording}`)" />
    </div>
    <ol v-else class="flex flex-col gap-2.5">
      <li v-for="s in activeSlots" :key="s.scheduleId">
        <LessonCard :lesson="s" :audience="audience" :state="stateOf(s)" :clickable="editable" show-time @click="editable && emit('select', s)" />
      </li>
    </ol>
  </div>

  <!-- Computers -->
  <div v-else class="flex flex-col gap-4">
    <div class="grid gap-4" :style="{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }">
      <section
        v-for="d in days"
        :key="d.dow"
        class="panel overflow-hidden flex flex-col"
        :class="d.dow === clock.dayOfWeek ? 'ring-2 ring-primary/60' : ''"
      >
        <header
          class="px-3 py-2.5 border-b border-line flex items-center justify-between gap-2"
          :class="d.dow === clock.dayOfWeek ? 'bg-primary text-white' : 'bg-surface-2'"
        >
          <h2 class="text-sm font-bold truncate">{{ $t(`week_schedule.day_${d.dow}`) }}</h2>
          <span class="text-[11px] font-semibold tnum" :class="d.dow === clock.dayOfWeek ? 'text-white/80' : 'text-ink-subtle'">{{ d.slots.length }}</span>
        </header>
        <div class="p-2 flex flex-col gap-2 flex-1">
          <p v-if="!d.slots.length" class="py-6 text-center text-xs text-ink-subtle">{{ $t('week_schedule.no_lessons') }}</p>
          <LessonCard
            v-for="s in d.slots"
            :key="s.scheduleId"
            :lesson="s"
            :audience="audience"
            :state="stateOf(s)"
            :clickable="editable"
            show-time
            compact
            @click="editable && emit('select', s)"
          />
        </div>
      </section>
    </div>
  </div>
</template>
