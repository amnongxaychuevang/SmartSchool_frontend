<template>
  <div class="contents">
  <!-- Lesson-by-lesson records: a table on computers, cards on phones. "Skipped" marks a
       student who was in school that day (tapped in / marked present) but absent from the lesson. -->
  <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-12" />
  <div v-else-if="!list.rows.value.length" class="panel">
    <EmptyState icon="calendar" :title="emptyTitle || $t('lesson_att.empty')" />
  </div>

  <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
    <div class="overflow-x-auto">
      <table class="data-table w-full">
        <thead>
          <tr>
            <th class="w-10 text-center">#</th>
            <th>{{ $t('lesson_att.col_lesson') }}</th>
            <th v-if="showStudent">{{ $t('teacherPortal.student_name') }}</th>
            <th>{{ $t('lesson_att.col_subject') }}</th>
            <th>{{ $t('lesson_att.col_teacher') }}</th>
            <th>{{ $t('teacherPortal.status') }}</th>
            <th>{{ $t('lesson_att.col_day') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in list.rows.value" :key="r.id">
            <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
            <td class="whitespace-nowrap">
              <p class="text-sm text-ink tnum">{{ fmt.date(r.date) }}</p>
              <p class="text-[11px] text-ink-subtle tnum mt-0.5">{{ timeRange(r) }}</p>
            </td>
            <td v-if="showStudent">
              <p class="text-sm font-medium text-ink whitespace-nowrap">{{ pick(r.student.fullNameLo, r.student.fullNameEn) }}</p>
              <p class="text-[11px] text-ink-subtle mt-0.5"><span class="font-mono">{{ r.student.studentCode }}</span> · {{ pick(r.class.classNameLo, r.class.classNameEn) }}</p>
            </td>
            <td class="text-sm text-ink">{{ pick(r.subject.subjectNameLo, r.subject.subjectNameEn) }}</td>
            <td class="text-sm text-ink-muted whitespace-nowrap">{{ r.teacher ? pick(r.teacher.fullNameLo, r.teacher.fullNameEn) : '—' }}</td>
            <td class="whitespace-nowrap">
              <StatusBadge :status="r.status" :label="$t(`teacherPortal.${r.status}`)" />
              <span v-if="skipped(r)" class="ml-1.5 rounded-full bg-danger text-white px-2 py-0.5 text-[11px] font-semibold">{{ $t('lesson_att.skipped') }}</span>
            </td>
            <td class="text-xs text-ink-muted whitespace-nowrap">{{ dayText(r, false) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <PagedListFooter :list="list" />
  </section>

  <template v-else>
    <ul class="flex flex-col gap-2.5">
      <li v-for="r in list.rows.value" :key="r.id" class="panel p-3.5 flex items-start gap-3">
        <ValueTile :value="Number(r.date.slice(8, 10))" :caption="$t(`calendar.month_${Number(r.date.slice(5, 7))}`)" />
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p v-if="showStudent" class="text-xs font-semibold text-primary truncate">{{ pick(r.student.fullNameLo, r.student.fullNameEn) }} · {{ pick(r.class.classNameLo, r.class.classNameEn) }}</p>
              <p class="text-sm font-semibold text-ink">{{ pick(r.subject.subjectNameLo, r.subject.subjectNameEn) }}</p>
            </div>
            <div class="shrink-0 flex flex-col items-end gap-1">
              <StatusBadge :status="r.status" :label="$t(`teacherPortal.${r.status}`)" />
              <span v-if="skipped(r)" class="rounded-full bg-danger text-white px-2 py-0.5 text-[11px] font-semibold">{{ $t('lesson_att.skipped') }}</span>
            </div>
          </div>
          <p class="text-xs text-ink-muted tnum mt-0.5">{{ timeRange(r) }}<template v-if="r.teacher"> · {{ pick(r.teacher.fullNameLo, r.teacher.fullNameEn) }}</template></p>
          <p class="text-[11px] text-ink-subtle mt-0.5">{{ dayText(r) }}</p>
        </div>
      </li>
    </ul>
    <PagedListFooter :list="list" />
  </template>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { PagedList } from '../../composables/usePagedList';
import type { LessonRecord } from '../../domain/models/LessonAttendance';
import StatusBadge from '../StatusBadge.vue';

defineProps<{
  list: PagedList<LessonRecord>;
  /** Several students in one list: say whose each lesson is. */
  showStudent?: boolean;
  emptyTitle?: string;
}>();

const { t, locale } = useI18n();
const fmt = useFormat();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const hhmm = (time: string | null) => (time ? String(time).slice(11, 16) : '');
const timeRange = (r: LessonRecord) => (r.periodEnd ? `${hhmm(r.periodStart)} – ${hhmm(r.periodEnd)}` : hhmm(r.periodStart));
/** In school that day but absent from this lesson. */
const skipped = (r: LessonRecord) => r.status === 'absent' && (r.day?.status === 'present' || r.day?.status === 'late');
const dayText = (r: LessonRecord, prefix = true) => {
  if (!r.day) return prefix ? t('lesson_att.day_none') : '—';
  const status = t(`teacherPortal.${r.day.status}`);
  const label = prefix ? t('lesson_att.day_status', { status }) : status;
  return r.day.firstCheckIn ? `${label} · ${t('period_att.gate_in', { time: fmt.time(r.day.firstCheckIn) })}` : label;
};
</script>
