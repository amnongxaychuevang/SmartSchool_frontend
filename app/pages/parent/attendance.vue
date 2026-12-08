<template>
  <div class="flex flex-col gap-4 lg:gap-6">
    <!-- By day (gate taps, leave, morning register) or lesson by lesson (each subject teacher's register) -->
    <TabBar
      v-model="view"
      :tabs="[
        { value: 'daily', label: $t('lesson_att.tab_daily') },
        { value: 'lessons', label: $t('lesson_att.tab_lessons') },
      ]"
    />

    <!-- Filters (the topbar already names the page); on a phone one row that swipes sideways.
         Only this parent's own children: the server checks the link for every request. -->
    <div class="flex flex-row items-center gap-2 overflow-x-auto [scrollbar-width:none] -my-1 py-1">
      <AppSelect
        v-if="parentStore.children.length > 1"
        v-model="selectedChildId"
        class="input-field w-auto min-w-max sm:min-w-0 sm:w-56"
        clearable
        :aria-label="$t('parentPortal.select_child')"
        @change="reload"
      >
        <option value="">{{ $t('parentPortal.all_children') }}</option>
        <option v-for="child in parentStore.children" :key="child.studentId" :value="child.studentId">
          {{ ($i18n.locale === 'lo' ? child.fullNameLo : child.fullNameEn) || child.fullNameEn }}
        </option>
      </AppSelect>
      <AppSelect
        v-model="month"
        class="input-field w-auto min-w-max sm:min-w-0 sm:w-44 tnum"
        clearable
        :aria-label="$t('parentPortal.month')"
        @change="reload"
      >
        <option value="">{{ $t('parentPortal.all_months') }}</option>
        <option v-for="m in monthOptions" :key="m.value" :value="m.value">{{ m.label }}</option>
      </AppSelect>
      <AppSelect
        v-model="status"
        class="input-field w-auto min-w-max sm:min-w-0 sm:w-40"
        clearable
        :aria-label="$t('parentPortal.status')"
        @change="reload"
      >
        <option value="">{{ $t('parentPortal.all_statuses') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ $t(`teacherPortal.${s}`) }}</option>
      </AppSelect>
    </div>

    <!-- The chosen month at a glance: days (or lessons) per status. A box also filters the list to that status. -->
    <div v-if="view === 'lessons' && lessonSummary" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <button
        v-for="s in STATUSES"
        :key="s"
        type="button"
        class="panel px-4 py-3 flex items-center justify-between gap-2 text-left transition-shadow"
        :class="status === s ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-line-strong'"
        :aria-pressed="status === s"
        @click="toggleStatus(s)"
      >
        <StatusBadge :status="s" :label="$t(`teacherPortal.${s}`)" />
        <span class="text-lg font-bold text-ink tnum">{{ lessonSummary[s] }} <span class="text-xs font-normal text-ink-muted">{{ $t('lesson_att.lessons_unit') }}</span></span>
      </button>
    </div>
    <LessonRecordList v-if="view === 'lessons'" :list="lessonList" :show-student="showStudent" />

    <div v-if="view === 'daily' && summary" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <button
        v-for="s in STATUSES"
        :key="s"
        type="button"
        class="panel px-4 py-3 flex items-center justify-between gap-2 text-left transition-shadow"
        :class="status === s ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-line-strong'"
        :aria-pressed="status === s"
        @click="toggleStatus(s)"
      >
        <StatusBadge :status="s" :label="$t(`teacherPortal.${s}`)" />
        <span class="text-lg font-bold text-ink tnum">{{ summary[s] }} <span class="text-xs font-normal text-ink-muted">{{ $t('parentPortal.days') }}</span></span>
      </button>
    </div>

    <div v-if="view === 'daily'" :class="isApp && rows.length ? '' : 'panel overflow-hidden'">
      <LoadingSpinner v-if="loading && !rows.length" />
      <EmptyState v-else-if="!rows.length" icon="calendar" :title="$t('parentPortal.no_attendance')" />
      <!-- Phones/tablets: one card per day -->
      <ul v-else-if="isApp" class="flex flex-col gap-2.5">
        <li v-for="att in rows" :key="att.id" class="panel p-4 flex items-center gap-3">
          <ValueTile :value="Number(att.date.slice(8, 10))" :caption="$t(`calendar.month_${Number(att.date.slice(5, 7))}`)" />
          <div class="flex-1 min-w-0">
            <p v-if="showStudent" class="text-xs font-semibold text-primary truncate">{{ studentName(att.student) }} · {{ className(att.student.class) }}</p>
            <!-- In and out side by side: a small label over each time -->
            <dl class="mt-1 grid grid-cols-2 gap-x-3">
              <div class="min-w-0">
                <dt class="text-[11px] leading-snug text-ink-muted">{{ $t('parentPortal.check_in_time') }}</dt>
                <dd class="text-sm tnum text-ink leading-snug">{{ att.firstCheckIn ? checkInTime(att.firstCheckIn) : '—' }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-[11px] leading-snug text-ink-muted">{{ $t('parentPortal.check_out_time') }}</dt>
                <dd class="text-sm tnum leading-snug">
                  <span v-if="att.lastCheckOut" class="text-ink">{{ checkInTime(att.lastCheckOut) }}</span>
                  <span v-else-if="att.firstCheckIn" class="text-xs font-semibold" :class="att.date.slice(0, 10) === today ? 'text-ink-subtle' : 'text-warning'">{{ $t(att.date.slice(0, 10) === today ? 'parentPortal.not_out_yet' : 'parentPortal.not_checked_out') }}</span>
                  <span v-else class="text-ink">—</span>
                </dd>
              </div>
            </dl>
          </div>
          <StatusBadge class="shrink-0" :status="att.status" :label="$t(`teacherPortal.${att.status}`)" />
        </li>
      </ul>
      <!-- Only the table scrolls sideways on a phone; the pagination / load-more stays put below it -->
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('parentPortal.date') }}</th>
              <th v-if="showStudent">{{ $t('parentPortal.student') }}</th>
              <th v-if="showStudent">{{ $t('parentPortal.class') }}</th>
              <th>{{ $t('parentPortal.status') }}</th>
              <th>{{ $t('parentPortal.check_in_time') }}</th>
              <th>{{ $t('parentPortal.check_out_time') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(att, i) in rows" :key="att.id">
              <td class="text-center text-xs text-ink-subtle tnum">{{ rowOffset + i + 1 }}</td>
              <td class="text-sm tnum whitespace-nowrap">{{ fmt.date(att.date) }}</td>
              <td v-if="showStudent" class="text-sm font-semibold whitespace-nowrap">{{ studentName(att.student) }}</td>
              <td v-if="showStudent" class="text-sm">{{ className(att.student.class) }}</td>
              <td><StatusBadge :status="att.status" :label="$t(`teacherPortal.${att.status}`)" /></td>
              <td class="text-sm tnum">
                <span v-if="att.firstCheckIn">{{ checkInTime(att.firstCheckIn) }}</span>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="text-sm tnum">
                <span v-if="att.lastCheckOut">{{ checkInTime(att.lastCheckOut) }}</span>
                <!-- Came in but the card was never scanned at the gate on the way out -->
                <span v-else-if="att.firstCheckIn" class="text-xs" :class="att.date.slice(0, 10) === today ? 'text-ink-subtle' : 'text-warning'">
                  {{ $t(att.date.slice(0, 10) === today ? 'parentPortal.not_out_yet' : 'parentPortal.not_checked_out') }}
                </span>
                <span v-else class="text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- App (phone/tablet): no pages; the next 30 load as the reader nears the end -->
      <!-- (nothing is shown at the end; a spinner only while the next batch loads) -->
      <div v-if="isApp" ref="sentinel" class="flex justify-center" :class="loading && rows.length ? 'py-4' : 'h-px'">
        <LoadingSpinner v-if="loading && rows.length" size="sm" padding="py-0" />
      </div>
      <PaginationBar
        v-else-if="total > 0"
        :loading="loading"
        :current-page="page"
        :total-pages="totalPages"
        :total="total"
        :page-size="pageSize"
        @update:page="(p) => load(p)"
        @update:page-size="(size) => { pageSize = size; load(1); }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useAppMode, useLoadMore } from '../../composables/useAppMode';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository, type ChildAttendancePage } from '../../infrastructure/api/ParentRepository';
import { useI18n } from 'vue-i18n';
import StatusBadge from '../../components/StatusBadge.vue';
import LessonRecordList from '../../components/attendance/LessonRecordList.vue';
import { usePagedList } from '../../composables/usePagedList';
import type { LessonPage, LessonRecord } from '../../domain/models/LessonAttendance';

const { t, locale } = useI18n();
const fmt = useFormat();

definePageMeta({ layout: 'parent' });
useHead({ title: computed(() => `${t('parentPortal.childs_attendance')} — ${t('parentPortal.title')}`) });

const parentStore = useParentStore();

const STATUSES = ['present', 'late', 'absent', 'excused'] as const;
const checkInTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// Months to pick: this month (school time) and the eleven before it. Default: this month.
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' });
const currentMonth = today.slice(0, 7);
const monthOptions = computed(() => {
  const [y, m] = currentMonth.split('-').map(Number) as [number, number];
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    // Month names from i18n: not every browser has Lao month names built in.
    return { value: d.toISOString().slice(0, 7), label: `${t(`calendar.month_${d.getUTCMonth() + 1}`)} ${d.getUTCFullYear()}` };
  });
});

// Empty = all of this parent's children (the default); otherwise one of them.
const selectedChildId = ref<number | ''>('');
const month = ref(currentMonth);
const status = ref<'' | (typeof STATUSES)[number]>('');
function toggleStatus(s: (typeof STATUSES)[number]) {
  status.value = status.value === s ? '' : s;
  reload();
}

// The "by lesson" tab: the same filters, one page (or batch) of lessons.
const view = ref<'daily' | 'lessons'>('daily');
const lessonSummary = ref<LessonPage['summary'] | null>(null);
const lessonList = usePagedList<LessonRecord>(async (p, limit) => {
  const res = await parentRepository.getLessonAttendancePage({ studentId: selectedChildId.value || null, month: month.value, status: status.value, page: p, limit });
  lessonSummary.value = res.summary;
  return res;
});
const rows = ref<ChildAttendancePage['items']>([]);
// With several children in one list, each day says whose it is.
const showStudent = computed(() => selectedChildId.value === '' && parentStore.children.length > 1);
const studentName = (s: { fullNameEn: string; fullNameLo: string } | undefined) =>
  (s ? (locale.value === 'lo' ? s.fullNameLo || s.fullNameEn : s.fullNameEn || s.fullNameLo) : '') || '—';
const className = (c: { classNameEn: string; classNameLo: string } | null) =>
  (c ? (locale.value === 'lo' ? c.classNameLo || c.classNameEn : c.classNameEn || c.classNameLo) : '') || '—';
const summary = ref<ChildAttendancePage['summary'] | null>(null);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const loading = ref(false);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));

// Phone/tablet: one growing list, 30 days at a time. Desktop: pages.
const APP_BATCH = 30;
const isApp = useAppMode();
const sentinel = ref<HTMLElement | null>(null);
const rowOffset = computed(() => (isApp.value ? 0 : (page.value - 1) * pageSize.value));
let loadedAsApp: boolean | null = null;

async function load(p = page.value, append = false) {
  loading.value = true;
  loadedAsApp = isApp.value;
  try {
    const limit = isApp.value ? APP_BATCH : pageSize.value;
    const res = await parentRepository.getAttendancePage({ studentId: selectedChildId.value || null, month: month.value, status: status.value, page: p, limit });
    const data = res.data;
    rows.value = append ? [...rows.value, ...(data?.items ?? [])] : data?.items ?? [];
    total.value = data?.total ?? 0;
    summary.value = data?.summary ?? null;
    page.value = p;
  } catch (err) {
    console.error('Failed to load attendance', err);
    if (append) return; // keep what is already on screen
    rows.value = [];
    total.value = 0;
    summary.value = null;
  } finally {
    loading.value = false;
  }
}

const reload = () => (view.value === 'lessons' ? lessonList.reload() : load(1));
watch(view, () => reload());

const { recheck } = useLoadMore(sentinel, () => {
  if (!loading.value && rows.value.length < total.value) load(page.value + 1, true).then(recheck);
});
// Turning a tablet, or resizing past lg, switches between pages and the growing list.
watch(isApp, (app) => {
  if (loadedAsApp !== null && app !== loadedAsApp) load(1);
});

onMounted(async () => {
  await Promise.all([parentStore.fetchChildren(), load(1)]);
});
</script>
