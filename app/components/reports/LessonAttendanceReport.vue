<template>
  <!-- Lesson-by-lesson attendance across the school: each subject teacher's register.
       "Skipped only" lists students who were in school that day but absent from a lesson. -->
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-2">
      <DateRangeFilter v-model:from="from" v-model:to="to" :max="today" @change="list.reload()" />
      <AppSelect v-model="classId" class="input-field w-full sm:w-48" :aria-label="$t('common.class')" @change="list.reload()">
        <option :value="null">{{ $t('assignments.all_classes') }}</option>
        <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
      </AppSelect>
      <AppSelect v-model="status" class="input-field w-full sm:w-40" :disabled="skippedOnly" :aria-label="$t('teacherPortal.status')" @change="list.reload()">
        <option value="">{{ $t('parentPortal.all_statuses') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ $t(`teacherPortal.${s}`) }}</option>
      </AppSelect>
      <button
        type="button"
        class="h-10 px-3.5 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        :class="skippedOnly ? 'border-danger bg-danger-soft text-danger' : 'border-line text-ink-muted hover:text-ink hover:bg-surface-2'"
        :aria-pressed="skippedOnly"
        @click="skippedOnly = !skippedOnly; list.reload()"
      >
        <span class="h-2 w-2 rounded-full" :class="skippedOnly ? 'bg-danger' : 'bg-line-strong'" aria-hidden="true" />
        {{ $t('lesson_att.skipped_only') }}
      </button>
      <ExportButton
        class="sm:ml-auto"
        path="/reports/lesson-attendance/export"
        permission="reports.export"
        :filters="exportFilters"
        :file-base="`lesson-attendance-${from}-${to}`"
        :disabled="!list.total.value"
      />
    </div>

    <p v-if="error" role="alert" class="rounded-lg border border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ error }}</p>

    <!-- Lessons per status over the range -->
    <div v-if="summary" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div v-for="s in STATUSES" :key="s" class="panel px-4 py-3 flex items-center justify-between gap-2">
        <StatusBadge :status="s" :label="$t(`teacherPortal.${s}`)" />
        <span class="text-lg font-bold text-ink tnum">{{ fmt.number(summary[s]) }} <span class="text-xs font-normal text-ink-muted">{{ $t('lesson_att.lessons_unit') }}</span></span>
      </div>
    </div>

    <LessonRecordList :list="list" show-student :empty-title="skippedOnly ? $t('lesson_att.empty_skipped') : undefined" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useApiClient } from '../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../infrastructure/api/types';
import { usePagedList } from '../../composables/usePagedList';
import { schoolToday } from '../../utils/schoolDate';
import type { LessonPage, LessonRecord, LessonStatus } from '../../domain/models/LessonAttendance';
import LessonRecordList from '../attendance/LessonRecordList.vue';
import StatusBadge from '../StatusBadge.vue';

const { locale } = useI18n();
const fmt = useFormat();
const api = useApiClient();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';

const STATUSES: LessonStatus[] = ['present', 'late', 'absent', 'excused'];
const today = schoolToday();
// Default: the last seven days.
const weekAgo = new Date(Date.parse(`${today}T00:00:00Z`) - 6 * 86_400_000).toISOString().slice(0, 10);
const from = ref(weekAgo);
const to = ref(today);
const classId = ref<number | null>(null);
const status = ref<LessonStatus | ''>('');
const skippedOnly = ref(false);
const classes = ref<{ classId: number; classNameEn: string; classNameLo: string }[]>([]);
const summary = ref<LessonPage['summary'] | null>(null);
const error = ref('');

// The same filters as the list, for the Excel export.
const exportFilters = computed(() => ({
  from: from.value,
  to: to.value,
  classId: classId.value,
  ...(skippedOnly.value ? { skipped: '1' } : { status: status.value || undefined }),
}));

const list = usePagedList<LessonRecord>(async (page, limit) => {
  error.value = '';
  try {
    const res = await api<ApiResponse<LessonPage>>('/reports/lesson-attendance', {
      query: {
        from: from.value,
        to: to.value,
        page,
        limit,
        ...(classId.value ? { classId: classId.value } : {}),
        ...(skippedOnly.value ? { skipped: '1' } : status.value ? { status: status.value } : {}),
      },
    });
    summary.value = res.data.summary;
    return res.data;
  } catch (err) {
    error.value = getErrorMessage(err);
    throw err;
  }
});

onMounted(async () => {
  const [cls] = await Promise.all([
    api<ApiResponse<{ classId: number; classNameEn: string; classNameLo: string }[]>>('/classes/all').catch(() => ({ data: [] })),
    list.reload(),
  ]);
  classes.value = cls.data;
});
</script>
