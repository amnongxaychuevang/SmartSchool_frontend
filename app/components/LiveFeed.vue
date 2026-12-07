<template>
  <div class="glass-panel p-3 flex flex-col h-full">
    <!-- One row: title + live dot | today's totals (whole day) | view all -->
    <div class="flex items-center flex-wrap gap-x-3 gap-y-1 mb-2">
      <h3 class="text-sm font-semibold text-ink flex items-center gap-2">
        <span class="w-1.5 h-5 bg-teal-500 rounded-full" />
        {{ $t('admin.live_checkin_feed') }}
      </h3>
      <div v-if="loaded && !forbidden" class="flex items-center gap-3 text-xs text-ink-muted">
        <span class="flex items-center gap-1.5">{{ $t('admin.feed_in') }} <b class="text-ink tnum">{{ counts.checkIn }}</b></span>
        <span class="flex items-center gap-1.5">{{ $t('admin.feed_out') }} <b class="text-ink tnum">{{ counts.checkOut }}</b></span>
      </div>
      <NuxtLink to="/admin/attendance/kiosk" class="ml-auto text-xs text-teal-600 dark:text-teal-400 hover:underline">{{ $t('admin.view_all') }} →</NuxtLink>
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto">
      <LoadingSpinner v-if="!loaded" size="sm" padding="py-8" />
      <EmptyState v-else-if="forbidden" :title="$t('admin.feed_no_access')" size="sm" />
      <EmptyState v-else-if="logs.length === 0" :title="$t('admin.waiting_for_scans')" size="sm" />
      <transition-group v-else name="list" tag="ul" class="flex flex-col gap-1.5">
        <li
          v-for="log in logs"
          :key="log.logId"
          class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-line bg-surface-2/60"
        >
          <PersonAvatar :name="log.name" :photo-url="log.photoUrl" size="sm" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-ink truncate leading-tight">{{ log.name }}</p>
            <p class="text-[11px] text-ink-muted truncate leading-tight mt-0.5" :title="log.gate || undefined">
              <span class="font-mono tnum">{{ log.code }}</span><span v-if="log.className"> · {{ log.className }}</span>
            </p>
          </div>
          <div class="flex flex-col items-end gap-0.5 shrink-0">
            <span
              class="text-[11px] font-semibold px-1.5 py-0.5 rounded"
              :class="log.logType === 'check_in' ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'"
            >{{ log.logType === 'check_in' ? $t('admin.feed_in') : $t('admin.feed_out') }}</span>
            <span class="text-[11px] text-ink-subtle tnum">
              <span v-if="log.late" class="text-danger font-medium">{{ $t('admin.feed_late', { d: f.minutes(log.late) }) }} · </span>{{ f.time(log.time) }}
            </span>
          </div>
        </li>
      </transition-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSocketClient } from '../infrastructure/websocket/socketClient';
import { useApiClient } from '../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../infrastructure/api/endpoints';
import type { ApiResponse } from '../infrastructure/api/types';
import { useFormat } from '../composables/useFormat';

const MAX_ROWS = 5;

interface StudentInfo {
  studentCode?: string;
  fullNameEn?: string;
  fullNameLo?: string;
  photoUrl?: string | null;
  classStudents?: { class: { classNameEn: string; classNameLo: string } }[];
  class?: { classNameEn: string; classNameLo: string } | null;
}
interface FeedRow {
  logId: number;
  name: string;
  code: string;
  className: string;
  photoUrl: string | null;
  logType: 'check_in' | 'check_out';
  gate: string;
  late: number | null;
  time: string;
}
interface TodayScans {
  logs: { logId: number; logType: 'check_in' | 'check_out'; logTime: string; gateLocationEn: string | null; lateMinutes: number | null; student: StudentInfo | null }[];
  counts: { checkIn: number; checkOut: number };
}
interface LiveScan {
  logId?: number;
  logType: 'check_in' | 'check_out';
  time: string;
  gateLocation?: string | null;
  lateMinutes?: number | null;
  student?: StudentInfo | null;
}

const { t, locale } = useI18n();
const f = useFormat();
const { connect, disconnect, on, off } = useSocketClient();
const logs = ref<FeedRow[]>([]);
const counts = ref({ checkIn: 0, checkOut: 0 });
const loaded = ref(false);
const forbidden = ref(false);

const pick = (lo?: string, en?: string) => (locale.value === 'lo' ? lo || en : en || lo) || '';

function toRow(logId: number, logType: FeedRow['logType'], time: string, gate: string | null | undefined, late: number | null | undefined, s: StudentInfo | null | undefined): FeedRow {
  const cls = s?.class ?? s?.classStudents?.[0]?.class ?? null;
  return {
    logId,
    name: pick(s?.fullNameLo, s?.fullNameEn) || t('admin.unknown'),
    code: s?.studentCode || '',
    className: cls ? pick(cls.classNameLo, cls.classNameEn) : '',
    photoUrl: s?.photoUrl ?? null,
    logType,
    gate: gate || '',
    late: logType === 'check_in' && late && late > 0 ? late : null,
    time,
  };
}

// Today's latest scans, so the panel is not empty until the next card tap.
async function loadToday() {
  try {
    const res = await useApiClient()<ApiResponse<TodayScans>>(`${API_ENDPOINTS.attendance.scansToday}?limit=${MAX_ROWS}`);
    logs.value = res.data.logs.map((l) => toRow(l.logId, l.logType, l.logTime, l.gateLocationEn, l.lateMinutes, l.student));
    counts.value = { ...res.data.counts };
  } catch (err) {
    // No attendance permission: the server sends no live scans either.
    const e = err as { status?: unknown; statusCode?: unknown; response?: { status?: unknown } } | null;
    if (Number(e?.status ?? e?.statusCode ?? e?.response?.status) === 403) forbidden.value = true;
  } finally {
    loaded.value = true;
  }
}

function onScan(data: LiveScan) {
  const logId = Number(data.logId) || Date.now();
  if (logs.value.some((l) => l.logId === logId)) return;
  logs.value.unshift(toRow(logId, data.logType, data.time, data.gateLocation, data.lateMinutes, data.student));
  if (logs.value.length > MAX_ROWS) logs.value.pop();
  if (data.logType === 'check_in') counts.value.checkIn++;
  else counts.value.checkOut++;
}

onMounted(() => {
  connect();
  on('live-feed-update', onScan);
  loadToday();
});

onUnmounted(() => {
  off('live-feed-update');
  disconnect();
});
</script>

<style scoped>
.list-enter-active {
  transition: all 0.4s ease;
}
.list-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}
@media (prefers-reduced-motion: reduce) {
  .list-enter-active { transition: none; }
}
</style>
