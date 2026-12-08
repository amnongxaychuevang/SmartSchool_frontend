<template>
  <div class="flex flex-col gap-4 lg:gap-6">
    <PageHeader :title="$t('nav.dashboard')" />

    <!-- One card per class: today's attendance (from the gate) at a glance.
         Phones: swipe sideways between classes; wider screens: side by side. -->
    <LoadingSpinner v-if="teacherStore.loadingClasses && !teacherStore.myClasses.length" class="py-8" />
    <div
      v-else-if="classCards.length"
      class="scrollbar-none flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 xl:grid-cols-3 sm:overflow-visible"
    >
      <article
        v-for="card in classCards"
        :key="card.classId"
        class="panel p-4 flex flex-col gap-3 snap-center shrink-0 sm:w-auto"
        :class="classCards.length > 1 ? 'w-[86%]' : 'w-full'"
      >
        <div class="flex items-center gap-3">
          <ValueTile size="sm">
            <IconClasses class="h-5 w-5" />
          </ValueTile>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-ink truncate">{{ card.name }}</p>
            <p class="text-xs text-ink-muted tnum">{{ $t('teacherHome.students_n', { n: card.students }) }}</p>
          </div>
          <span v-if="card.loaded" class="shrink-0" :class="card.unmarked ? 'badge-warning' : 'badge-success'">
            {{ card.unmarked ? $t('teacherHome.not_marked', { n: card.unmarked }) : $t('teacherHome.all_marked') }}
          </span>
        </div>

        <!-- Today -->
        <div>
          <div class="flex items-baseline justify-between gap-2 mb-1.5">
            <span class="text-xs font-semibold text-ink-muted">{{ $t('teacherHome.today_attendance') }}</span>
            <span class="text-xs tnum text-ink-muted">{{ $t('teacherHome.came_of', { n: card.counts.present + card.counts.late, total: card.students }) }}</span>
          </div>
          <AttendanceBar :counts="card.counts" :total="card.students" />
        </div>
      </article>
    </div>
    <div v-else class="panel">
      <EmptyState icon="users" :title="$t('teacherHome.no_classes')" />
    </div>

    <!-- Shortcuts to pages that are not bottom tabs: an icon grid, as in a native app -->
    <nav v-if="shortcuts.length" class="panel p-2 grid grid-cols-5 lg:grid-cols-10 gap-0.5" :aria-label="$t('teacherPortal.quick_actions')">
      <NuxtLink
        v-for="a in shortcuts"
        :key="a.to"
        :to="a.to"
        class="min-w-0 flex flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2.5 hover:bg-surface-2 active:bg-surface-2 transition-colors"
      >
        <ValueTile size="sm" :tone="a.tone">
          <component :is="a.icon" class="h-5 w-5" />
        </ValueTile>
        <span class="max-w-full text-[11px] leading-tight text-center text-ink line-clamp-2">{{ $t(a.label) }}</span>
      </NuxtLink>
    </nav>

    <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
      <!-- Today's periods, the one on now (or next) marked -->
      <section class="panel overflow-hidden">
        <div class="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
          <h2 class="text-sm font-bold text-ink">{{ $t('teacherHome.today_schedule') }}</h2>
          <NuxtLink to="/teacher/schedule" class="text-xs font-semibold text-primary hover:underline">{{ $t('teacherHome.see_all') }}</NuxtLink>
        </div>
        <p v-if="teacherStore.loadingSchedules && !periods.length" class="px-4 pb-4 text-sm text-ink-subtle">…</p>
        <p v-else-if="!periods.length" class="px-4 pb-4 text-sm text-ink-subtle">{{ $t('teacherHome.no_periods') }}</p>
        <ul v-else class="divide-y divide-line">
          <li v-for="p in periods" :key="p.scheduleId" class="flex items-center gap-3 px-4 py-3" :class="p.state === 'past' ? 'opacity-55' : ''">
            <div class="w-14 shrink-0 text-center tnum leading-tight">
              <p class="text-sm font-bold text-ink">{{ p.start }}</p>
              <p class="text-[11px] text-ink-subtle">{{ p.end }}</p>
            </div>
            <div class="flex-1 min-w-0 border-l-2 pl-3" :class="p.state === 'now' ? 'border-mark-success' : p.state === 'next' ? 'border-mark-info' : 'border-line'">
              <p class="text-sm font-semibold text-ink truncate">{{ p.subject }}</p>
              <p class="text-xs text-ink-muted truncate">{{ p.cls }}<template v-if="p.room"> · {{ $t('teacherHome.room', { room: p.room }) }}</template></p>
            </div>
            <span v-if="p.state === 'now'" class="badge-success shrink-0">{{ $t('teacherHome.now') }}</span>
            <span v-else-if="p.state === 'next'" class="badge-info shrink-0">{{ $t('teacherHome.next') }}</span>
          </li>
        </ul>
      </section>

      <div class="flex flex-col gap-4">
        <!-- To do: classes not marked yet today, student leave to approve -->
        <section class="panel overflow-hidden">
          <h2 class="px-4 pt-3.5 pb-2 text-sm font-bold text-ink">{{ $t('teacherHome.todo') }}</h2>
          <p v-if="!todosLoaded" class="px-4 pb-4 text-sm text-ink-subtle">…</p>
          <p v-else-if="!todos.length" class="px-4 pb-4 text-sm text-ink-subtle">{{ $t('teacherHome.all_clear') }}</p>
          <ul v-else class="divide-y divide-line">
            <li v-for="item in todos" :key="item.key">
              <NuxtLink :to="item.to" class="flex items-center gap-3 px-4 py-3 hover:bg-surface-2 transition-colors">
                <ValueTile size="sm" :tone="item.tone">
                  <component :is="item.icon" class="h-5 w-5" />
                </ValueTile>
                <span class="flex-1 min-w-0">
                  <span class="block text-sm font-semibold text-ink truncate">{{ item.title }}</span>
                  <span class="block text-xs text-ink-muted truncate tnum">{{ item.detail }}</span>
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </NuxtLink>
            </li>
          </ul>
        </section>

        <!-- Latest announcements -->
        <section class="panel overflow-hidden">
          <div class="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
            <h2 class="text-sm font-bold text-ink">{{ $t('teacherHome.latest_news') }}</h2>
            <NuxtLink to="/teacher/announcements" class="text-xs font-semibold text-primary hover:underline">{{ $t('teacherHome.see_all') }}</NuxtLink>
          </div>
          <p v-if="news === null" class="px-4 pb-4 text-sm text-ink-subtle">…</p>
          <p v-else-if="!news.length" class="px-4 pb-4 text-sm text-ink-subtle">{{ $t('teacherPortal.no_announcements') }}</p>
          <ul v-else class="divide-y divide-line">
            <li v-for="a in news" :key="a.announcementId">
              <NuxtLink to="/teacher/announcements" class="block px-4 py-3 hover:bg-surface-2 transition-colors">
                <span class="flex items-start justify-between gap-2">
                  <span class="text-sm font-semibold text-ink line-clamp-1">{{ pick(a.titleLo, a.titleEn) }}</span>
                  <span class="shrink-0 text-[11px] text-ink-subtle tnum">{{ f.date(a.publishDate) }}</span>
                </span>
                <span class="block mt-0.5 text-xs text-ink-muted line-clamp-1">{{ pick(a.contentLo, a.contentEn) }}</span>
              </NuxtLink>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted, resolveComponent, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTeacherStore } from '../../application/stores/teacher';
import { useModulesStore } from '../../application/stores/modules';
import { teacherRepository, type DailyAttendanceRecord, type PeriodCard } from '../../infrastructure/api/TeacherRepository';
import PageHeader from '../../components/PageHeader.vue';
import AttendanceBar, { type AttendanceCounts } from '../../components/AttendanceBar.vue';
import type { ValueTileTone } from '../../components/ValueTile.vue';
import { useFormat } from '../../composables/useFormat';
import { schoolToday } from '../../utils/schoolDate';
import type { Announcement, LeaveRequest } from '../../domain/models/School';

definePageMeta({ layout: 'teacher' });

const { t, locale } = useI18n();
const f = useFormat();
useHead({ title: () => `${t('nav.dashboard')} — ${t('layout.portal_teacher')}` });

const teacherStore = useTeacherStore();
const modulesStore = useModulesStore();
const today = schoolToday();
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';

// ── Classes: today's attendance per class ────────────────────────────────────
const records = reactive<Record<number, DailyAttendanceRecord[]>>({});
const classCards = computed(() => teacherStore.myClasses.map((c) => {
  const recs = records[c.classId];
  const counts: AttendanceCounts = { present: 0, late: 0, absent: 0, excused: 0 };
  for (const r of recs ?? []) counts[r.status] += 1;
  const students = c._count?.classStudents ?? 0;
  return {
    classId: c.classId,
    name: pick(c.classNameLo, c.classNameEn),
    students,
    counts,
    loaded: recs !== undefined,
    unmarked: recs ? Math.max(0, students - recs.length) : 0,
  };
}));

// ── Today's periods ──────────────────────────────────────────────────────────
// Times are stored as "1970-01-01THH:MM:00.000Z" wall-clock values: read the digits, don't convert.
const hhmm = (iso: string) => (iso ? iso.slice(11, 16) : '');
const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
const nowHHMM = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Vientiane', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const periods = computed(() => {
  const list = teacherStore.mySchedules
    .filter((s) => s.dayOfWeek === weekday)
    .map((s) => ({
      scheduleId: s.scheduleId,
      start: hhmm(s.startTime),
      end: hhmm(s.endTime),
      subject: pick(s.subject?.subjectNameLo, s.subject?.subjectNameEn),
      cls: pick(s.class?.classNameLo, s.class?.classNameEn),
      room: s.roomNumber,
      state: 'later' as 'past' | 'now' | 'next' | 'later',
    }))
    .sort((a, b) => a.start.localeCompare(b.start));
  for (const p of list) {
    if (p.end <= nowHHMM) p.state = 'past';
    else if (p.start <= nowHHMM) p.state = 'now';
  }
  // Nothing on right now: flag the next period.
  if (!list.some((p) => p.state === 'now')) {
    const next = list.find((p) => p.state === 'later');
    if (next) next.state = 'next';
  }
  return list;
});

// ── Shortcuts (pages that are not bottom tabs), each only if its module is on ───
type Shortcut = { to: string; label: string; icon: Component | string; tone: ValueTileTone };
const shortcuts = computed<Shortcut[]>(() => ([
  { to: '/teacher/schedule', label: 'teacherHome.qa_schedule', icon: resolveComponent('IconSchedule'), tone: 'primary' },
  { to: '/teacher/assignments', label: 'teacherHome.qa_assignments', icon: resolveComponent('IconLeave'), tone: 'success' },
  { to: '/teacher/behavior', label: 'teacherHome.qa_behavior', icon: resolveComponent('IconBehavior'), tone: 'warning' },
  { to: '/teacher/leaves', label: 'teacherHome.qa_leaves', icon: resolveComponent('IconAttendance'), tone: 'danger' },
  { to: '/teacher/my-leave', label: 'teacherHome.qa_my_leave', icon: resolveComponent('IconSchedule'), tone: 'primary' },
  { to: '/teacher/classes', label: 'teacherHome.qa_classes', icon: resolveComponent('IconClasses'), tone: 'success' },
  { to: '/teacher/students', label: 'teacherHome.qa_students', icon: resolveComponent('IconStudents'), tone: 'warning' },
  { to: '/teacher/calendar', label: 'teacherHome.qa_calendar', icon: resolveComponent('IconSchedule'), tone: 'danger' },
  { to: '/teacher/payslips', label: 'teacherHome.qa_payslips', icon: resolveComponent('IconWallet'), tone: 'neutral' },
  { to: '/teacher/announcements', label: 'teacherHome.qa_announcements', icon: resolveComponent('IconNotifications'), tone: 'neutral' },
] as Shortcut[]).filter((s) => modulesStore.pageEnabled(s.to)));

// ── To do ────────────────────────────────────────────────────────────────────
const pendingLeaves = ref<LeaveRequest[]>([]);
const lessonsDue = ref<PeriodCard[]>([]);
const todosLoaded = ref(false);
type Todo = { key: string; to: string; icon: Component | string; tone: ValueTileTone; title: string; detail: string };
const todos = computed<Todo[]>(() => {
  const list: Todo[] = [];
  // Lesson registers due today (being taught now, or past and not taken), as worked out by the server.
  for (const p of lessonsDue.value) {
    list.push({
      key: `att-${p.scheduleId}`, to: `/teacher/attendance?period=${p.scheduleId}`, icon: resolveComponent('IconAttendance'), tone: p.state === 'now' ? 'primary' : 'warning',
      title: t('teacherHome.todo_lesson', { subject: pick(p.subject.subjectNameLo, p.subject.subjectNameEn), cls: pick(p.class.classNameLo, p.class.classNameEn) }),
      detail: `${hhmm(p.startTime)} – ${hhmm(p.endTime)} · ${t(`period_att.state_${p.state}`)}`,
    });
  }
  for (const l of pendingLeaves.value) {
    const dates = l.endDate && l.endDate !== l.startDate ? `${f.date(l.startDate)} – ${f.date(l.endDate)}` : f.date(l.startDate);
    list.push({
      key: `lv-${l.leaveId}`, to: '/teacher/leaves', icon: resolveComponent('IconLeave'), tone: 'primary',
      title: l.student ? pick(l.student.fullNameLo, l.student.fullNameEn) : t('teacherPortal.leave_approvals'),
      detail: t('teacherHome.todo_leave_detail', { dates }),
    });
  }
  return list.slice(0, 5);
});

// ── Latest announcements ─────────────────────────────────────────────────────
const news = ref<Announcement[] | null>(null);

onMounted(async () => {
  teacherRepository.getAnnouncementPage({ page: 1, limit: 3 })
    .then((res) => { news.value = res.items.slice(0, 3); })
    .catch(() => { news.value = []; });
  teacherStore.fetchSchedules();

  await teacherStore.fetchMyClasses();
  await Promise.all([
    ...teacherStore.myClasses.map((c) => teacherRepository.getDailyAttendance(c.classId, today)
      .then((res) => { records[c.classId] = res.data.records; })
      .catch(() => { records[c.classId] = []; })),
    teacherRepository.getPeriodDay(today)
      .then((d) => { lessonsDue.value = d.todo.filter((p) => p.state === 'now' || p.state === 'missing'); })
      .catch(() => { lessonsDue.value = []; }),
    modulesStore.pageEnabled('/teacher/leaves')
      ? teacherRepository.getLeaveRequestPage({ page: 1, limit: 20 })
        .then((res) => { pendingLeaves.value = res.items.filter((l) => l.status === 'pending'); })
        .catch(() => { pendingLeaves.value = []; })
      : Promise.resolve(),
  ]);
  todosLoaded.value = true;
});
</script>
