<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ScheduleSlot } from '../../infrastructure/api/AcademicsRepository';

/**
 * One lesson in a weekly schedule. `audience` picks the second line: a teacher sees the
 * class; a parent and the admin (one class's timetable) see the teacher. `state` marks
 * today's lessons (now / next / done). `clickable` makes it a button (the admin edits it).
 */
const props = withDefaults(defineProps<{
  lesson: ScheduleSlot;
  audience: 'teacher' | 'student' | 'admin';
  state?: 'now' | 'next' | 'done' | null;
  showTime?: boolean;
  compact?: boolean;
  clickable?: boolean;
}>(), { state: null, showTime: false, compact: false, clickable: false });

const { t, locale } = useI18n();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
// A TIME column arrives as "1970-01-01THH:MM:00.000Z": take HH:MM as-is (no timezone shift).
const hhmm = (iso: string) => (iso ? iso.slice(11, 16) : '');

const subject = computed(() => pick(props.lesson.subject?.subjectNameLo, props.lesson.subject?.subjectNameEn) || '—');
const tag = computed(() => {
  if (props.audience === 'teacher') return pick(props.lesson.class?.classNameLo, props.lesson.class?.classNameEn) || '—';
  const teacher = pick(props.lesson.teacher?.fullNameLo, props.lesson.teacher?.fullNameEn);
  return teacher || (props.audience === 'admin' ? t('schedule_admin.no_teacher') : '—');
});
// The admin looks at a class's timetable: the class's wording ("in class now").
const wording = computed(() => (props.audience === 'teacher' ? 'teacher' : 'student'));

// Each subject keeps one accent colour across the week, so a glance finds it. (No red: it reads as an error.)
const ACCENTS = ['border-l-primary', 'border-l-success', 'border-l-warning', 'border-l-mark-info'];
const accent = computed(() => ACCENTS[(props.lesson.subjectId ?? 0) % ACCENTS.length]);
const stateLabel = computed(() => (props.state === 'now' || props.state === 'done'
  ? t(`week_schedule.${props.state}_${wording.value}`)
  : props.state === 'next' ? t('week_schedule.next') : ''));
</script>

<template>
  <component
    :is="clickable ? 'button' : 'article'"
    :type="clickable ? 'button' : undefined"
    class="block w-full text-left rounded-xl border border-line border-l-4 bg-surface shadow-sm"
    :class="[
      accent,
      compact ? 'px-2.5 py-2' : 'px-3.5 py-3',
      state === 'now' ? 'ring-1 ring-success-line' : '',
      state === 'done' ? 'opacity-60' : '',
      clickable ? 'cursor-pointer transition-shadow hover:shadow-md hover:border-primary/50 focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]' : '',
    ]"
  >
    <!-- Time on one line; on a full card the state mark sits at its right -->
    <div v-if="showTime" class="flex items-center justify-between gap-2">
      <p class="tnum whitespace-nowrap" :class="compact ? 'text-[11px] font-semibold text-ink-muted' : 'text-[13px] font-bold text-primary-ink'">{{ hhmm(lesson.startTime) }} – {{ hhmm(lesson.endTime) }}</p>
      <template v-if="!compact">
        <span v-if="state === 'now'" class="shrink-0 inline-flex items-center gap-1 rounded-full bg-success-soft text-success px-2 py-0.5 text-[11px] font-semibold">
          <span class="h-1.5 w-1.5 rounded-full bg-success animate-pulse" aria-hidden="true" />{{ stateLabel }}
        </span>
        <span v-else-if="state === 'next'" class="shrink-0 rounded-full bg-primary-soft text-primary-ink px-2 py-0.5 text-[11px] font-semibold">{{ stateLabel }}</span>
        <span v-else-if="state === 'done'" class="shrink-0 text-[11px] text-ink-subtle">{{ stateLabel }}</span>
      </template>
    </div>
    <div class="flex items-start justify-between gap-2" :class="showTime && !compact ? 'mt-0.5' : ''">
      <p class="font-semibold text-ink leading-snug" :class="compact ? 'text-[13px]' : 'text-[15px]'">{{ subject }}</p>
      <template v-if="!compact && !showTime">
        <span v-if="state === 'now'" class="shrink-0 inline-flex items-center gap-1 rounded-full bg-success-soft text-success px-2 py-0.5 text-[11px] font-semibold">
          <span class="h-1.5 w-1.5 rounded-full bg-success animate-pulse" aria-hidden="true" />{{ stateLabel }}
        </span>
        <span v-else-if="state === 'next'" class="shrink-0 rounded-full bg-primary-soft text-primary-ink px-2 py-0.5 text-[11px] font-semibold">{{ stateLabel }}</span>
        <span v-else-if="state === 'done'" class="shrink-0 text-[11px] text-ink-subtle">{{ stateLabel }}</span>
      </template>
    </div>
    <div class="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
      <span class="rounded-md bg-surface-2 px-1.5 py-0.5 font-semibold truncate max-w-full" :class="audience === 'admin' && !lesson.teacher ? 'text-warning' : 'text-ink'">{{ tag }}</span>
      <span v-if="lesson.roomNumber" class="text-ink-muted">{{ $t('week_schedule.room', { room: lesson.roomNumber }) }}</span>
      <template v-if="compact && state">
        <span v-if="state === 'now'" class="inline-flex items-center gap-1 rounded-full bg-success-soft text-success px-1.5 py-0.5 text-[10px] font-semibold">
          <span class="h-1.5 w-1.5 rounded-full bg-success animate-pulse" aria-hidden="true" />{{ stateLabel }}
        </span>
        <span v-else-if="state === 'next'" class="rounded-full bg-primary-soft text-primary-ink px-1.5 py-0.5 text-[10px] font-semibold">{{ stateLabel }}</span>
        <span v-else class="text-[10px] text-ink-subtle">{{ stateLabel }}</span>
      </template>
    </div>
  </component>
</template>
