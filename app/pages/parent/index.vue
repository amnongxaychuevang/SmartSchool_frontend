<template>
  <div class="flex flex-col gap-4 lg:gap-6">
    <PageHeader :title="$t('parentPortal.dashboard')" />

    <!-- One card per child: today at the gate, this month's attendance, wallet and unpaid bills.
         Phones: swipe sideways between children; wider screens: side by side. -->
    <LoadingSpinner v-if="parentStore.loadingChildren && !parentStore.children.length" class="py-8" />
    <div
      v-else-if="parentStore.children.length"
      class="scrollbar-none flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 xl:grid-cols-3 sm:overflow-visible"
    >
      <article
        v-for="card in cards"
        :key="card.child.studentId"
        class="panel p-4 flex flex-col gap-3 snap-center shrink-0 sm:w-auto"
        :class="cards.length > 1 ? 'w-[86%]' : 'w-full'"
      >
        <div class="flex items-center gap-3">
          <PersonAvatar :name="childName(card.child)" :photo-url="card.child.photoUrl" size="md" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-ink truncate">{{ childName(card.child) }}</p>
            <p class="text-xs text-ink-muted tnum truncate">{{ [childClass(card.child), card.child.studentCode].filter(Boolean).join(' · ') }}</p>
          </div>
          <StatusBadge v-if="card.today" class="shrink-0" :status="card.today.status" :label="$t(`teacherPortal.${card.today.status}`)" />
        </div>

        <!-- Today at the gate -->
        <NuxtLink to="/parent/attendance" class="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm hover:bg-line/60 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span class="text-ink-muted">{{ $t('parentHome.today') }}</span>
          <span v-if="card.gate" class="tnum text-ink truncate">{{ card.gate }}</span>
          <span v-else class="text-ink-subtle truncate">{{ $t('parentHome.not_scanned') }}</span>
        </NuxtLink>

        <!-- This month -->
        <div>
          <div class="flex items-baseline justify-between gap-2 mb-1.5">
            <span class="text-xs font-semibold text-ink-muted">{{ $t('parentHome.this_month') }}</span>
            <span v-if="card.month.total" class="text-xs tnum text-ink-muted">
              {{ $t('parentHome.attended_of', { n: card.month.present + card.month.late, total: card.month.total }) }}
            </span>
          </div>
          <AttendanceBar v-if="card.month.total" :counts="card.month" />
          <p v-else class="text-xs text-ink-subtle">{{ $t('parentHome.no_days') }}</p>
        </div>

        <!-- Money -->
        <div class="grid gap-2 border-t border-line pt-3" :class="walletOn ? 'grid-cols-2' : 'grid-cols-1'">
          <NuxtLink v-if="walletOn" to="/parent/wallet" class="min-w-0 rounded-xl px-1 -mx-1 hover:bg-surface-2 transition-colors">
            <p class="text-[11px] leading-snug text-ink-muted">{{ $t('parentHome.wallet') }}</p>
            <p class="text-base font-bold tnum text-ink truncate">{{ card.balance === undefined ? '…' : f.kip(card.balance) }}</p>
          </NuxtLink>
          <NuxtLink to="/parent/fees" class="min-w-0 rounded-xl px-1 -mx-1 hover:bg-surface-2 transition-colors">
            <p class="text-[11px] leading-snug text-ink-muted">{{ $t('parentHome.unpaid') }}</p>
            <p v-if="card.unpaidCount" class="text-base font-bold tnum text-warning truncate">
              {{ f.kip(card.unpaidTotal) }}
              <span class="text-xs font-semibold">· {{ $t('parentHome.bills', { n: card.unpaidCount }) }}</span>
            </p>
            <p v-else class="text-base font-bold text-success">{{ $t('parentHome.none') }}</p>
          </NuxtLink>
        </div>
      </article>
    </div>
    <div v-else class="panel">
      <EmptyState icon="users" :title="$t('parentHome.no_children')" />
    </div>

    <!-- Shortcuts to pages that are not bottom tabs: an icon grid, as in a native app -->
    <nav class="panel p-2 grid grid-cols-5 lg:grid-cols-10 gap-0.5" :aria-label="$t('parentPortal.quick_actions')">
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
      <!-- To do: bills to pay, homework to hand in, leave awaiting approval -->
      <section class="panel overflow-hidden">
        <h2 class="px-4 pt-3.5 pb-2 text-sm font-bold text-ink">{{ $t('parentHome.todo') }}</h2>
        <p v-if="!todosLoaded" class="px-4 pb-4 text-sm text-ink-subtle">…</p>
        <p v-else-if="!todos.length" class="px-4 pb-4 text-sm text-ink-subtle">{{ $t('parentHome.all_clear') }}</p>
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
              <span v-if="item.amount" class="shrink-0 text-sm font-bold tnum text-ink">{{ item.amount }}</span>
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <!-- Latest announcements -->
      <section class="panel overflow-hidden">
        <div class="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
          <h2 class="text-sm font-bold text-ink">{{ $t('parentHome.latest_news') }}</h2>
          <NuxtLink to="/parent/announcements" class="text-xs font-semibold text-primary hover:underline">{{ $t('parentHome.see_all') }}</NuxtLink>
        </div>
        <p v-if="news === null" class="px-4 pb-4 text-sm text-ink-subtle">…</p>
        <p v-else-if="!news.length" class="px-4 pb-4 text-sm text-ink-subtle">{{ $t('parentPortal.no_announcements') }}</p>
        <ul v-else class="divide-y divide-line">
          <li v-for="a in news" :key="a.announcementId">
            <NuxtLink to="/parent/announcements" class="block px-4 py-3 hover:bg-surface-2 transition-colors">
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
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted, resolveComponent, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useParentStore } from '../../application/stores/parent';
import { useModulesStore } from '../../application/stores/modules';
import { parentRepository, type ChildAssignment } from '../../infrastructure/api/ParentRepository';
import PageHeader from '../../components/PageHeader.vue';
import AttendanceBar, { type AttendanceCounts } from '../../components/AttendanceBar.vue';
import type { ValueTileTone } from '../../components/ValueTile.vue';
import { useFormat } from '../../composables/useFormat';
import { schoolToday } from '../../utils/schoolDate';
import type { Student } from '../../domain/models/Student';
import type { Announcement, DailyAttendance, LeaveRequest } from '../../domain/models/School';
import type { Invoice } from '../../domain/models/Finance';

definePageMeta({ layout: 'parent' });

const { t, locale } = useI18n();
const f = useFormat();
useHead({ title: () => `${t('parentPortal.dashboard')} — ${t('parentPortal.title')}` });

const parentStore = useParentStore();
const modulesStore = useModulesStore();
const walletOn = computed(() => modulesStore.isOn('wallet'));

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const childName = (c: Pick<Student, 'fullNameLo' | 'fullNameEn'>) => pick(c.fullNameLo, c.fullNameEn);
const childClass = (c: Student) => {
  const cls = c.classStudents?.[0]?.class;
  return cls ? pick(cls.classNameLo, cls.classNameEn) : '';
};

// ── Per child ────────────────────────────────────────────────────────────────
const days = reactive<Record<number, DailyAttendance[]>>({});
const balances = reactive<Record<number, number>>({});
const invoices = reactive<Record<number, Invoice[]>>({});
const assignments = reactive<Record<number, ChildAssignment[]>>({});

const today = schoolToday();
const todayOf = (id: number) => days[id]?.find((d) => d.date.slice(0, 10) === today) ?? null;
const monthOf = (id: number): AttendanceCounts & { total: number } => {
  const counts = { present: 0, late: 0, absent: 0, excused: 0, total: 0 };
  for (const d of days[id] ?? []) {
    if (d.date.slice(0, 7) !== today.slice(0, 7)) continue;
    counts[d.status] += 1;
    counts.total += 1;
  }
  return counts;
};
const unpaidOf = (id: number) => (invoices[id] ?? []).filter((inv) => inv.status === 'unpaid' || inv.status === 'partial');
// Everything one child's card shows.
const cards = computed(() => parentStore.children.map((child) => {
  const id = child.studentId;
  const todayRec = todayOf(id);
  const unpaid = unpaidOf(id);
  const gate = todayRec?.firstCheckIn
    ? [t('parentHome.in_at', { time: f.time(todayRec.firstCheckIn) }),
       todayRec.lastCheckOut ? t('parentHome.out_at', { time: f.time(todayRec.lastCheckOut) }) : ''].filter(Boolean).join(' · ')
    : '';
  return {
    child,
    today: todayRec,
    gate,
    month: monthOf(id),
    balance: balances[id] as number | undefined,
    unpaidCount: unpaid.length,
    unpaidTotal: unpaid.reduce((sum, inv) => sum + Number(inv.outstanding ?? 0), 0),
  };
}));

// ── Shortcuts (pages that are not bottom tabs), each only if its module is on ───
type Shortcut = { to: string; label: string; icon: Component | string; tone: ValueTileTone };
const shortcuts = computed<Shortcut[]>(() => ([
  { to: '/parent/grades', label: 'parentHome.qa_grades', icon: resolveComponent('IconReports'), tone: 'primary' },
  { to: '/parent/fees', label: 'parentHome.qa_fees', icon: resolveComponent('IconWallet'), tone: 'warning' },
  { to: '/parent/assignments', label: 'parentHome.qa_assignments', icon: resolveComponent('IconLeave'), tone: 'success' },
  { to: '/parent/leave', label: 'parentHome.qa_leave', icon: resolveComponent('IconSchedule'), tone: 'danger' },
  { to: '/parent/transport', label: 'parentHome.qa_transport', icon: resolveComponent('IconBus'), tone: 'warning' },
  { to: '/parent/schedule', label: 'parentHome.qa_schedule', icon: resolveComponent('IconSchedule'), tone: 'primary' },
  { to: '/parent/behavior', label: 'parentHome.qa_behavior', icon: resolveComponent('IconBehavior'), tone: 'success' },
  { to: '/parent/announcements', label: 'parentHome.qa_announcements', icon: resolveComponent('IconNotifications'), tone: 'danger' },
  { to: '/parent/library', label: 'parentHome.qa_library', icon: resolveComponent('IconBook'), tone: 'neutral' },
  { to: '/parent/calendar', label: 'parentHome.qa_calendar', icon: resolveComponent('IconSchedule'), tone: 'neutral' },
] as Shortcut[]).filter((s) => modulesStore.pageEnabled(s.to)));

// ── To do ────────────────────────────────────────────────────────────────────
const pendingLeaves = ref<LeaveRequest[]>([]);
const todosLoaded = ref(false);
type Todo = { key: string; to: string; icon: Component | string; tone: ValueTileTone; title: string; detail: string; amount?: string };
const todos = computed<Todo[]>(() => {
  const list: Todo[] = [];
  const nameOf = (id: number) => {
    const c = parentStore.children.find((x) => x.studentId === id);
    return c ? childName(c) : '';
  };
  // Bills, soonest due first
  const bills = parentStore.children.flatMap((c) => unpaidOf(c.studentId))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  for (const inv of bills) {
    list.push({
      key: `inv-${inv.invoiceId}`, to: '/parent/fees', icon: resolveComponent('IconWallet'),
      tone: inv.overdue ? 'danger' : 'warning',
      title: inv.feeStructure?.feeType ? pick(inv.feeStructure.feeType.nameLo, inv.feeStructure.feeType.nameEn) : inv.invoiceNo,
      detail: `${nameOf(inv.studentId)} · ${t('parentHome.due_on', { date: f.date(inv.dueDate) })}`,
      amount: f.kip(inv.outstanding),
    });
  }
  // Homework not handed in, due from today on, soonest first
  if (modulesStore.pageEnabled('/parent/assignments')) {
    const hw = parentStore.children.flatMap((c) => (assignments[c.studentId] ?? [])
      .filter((a) => !a.mySubmission && a.dueDate.slice(0, 10) >= today)
      .map((a) => ({ a, studentId: c.studentId })))
      .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));
    for (const { a, studentId } of hw) {
      list.push({
        key: `hw-${studentId}-${a.assignmentId}`, to: '/parent/assignments', icon: resolveComponent('IconLeave'), tone: 'primary',
        title: a.title,
        detail: `${nameOf(studentId)}${a.subject ? ` · ${pick(a.subject.subjectNameLo, a.subject.subjectNameEn)}` : ''} · ${t('parentHome.hand_in_by', { date: f.date(a.dueDate) })}`,
      });
    }
  }
  for (const l of pendingLeaves.value) {
    const dates = l.endDate && l.endDate !== l.startDate ? `${f.date(l.startDate)} – ${f.date(l.endDate)}` : f.date(l.startDate);
    list.push({
      key: `lv-${l.leaveId}`, to: '/parent/leave', icon: resolveComponent('IconSchedule'), tone: 'neutral',
      title: l.student ? childName(l.student) : t('parentPortal.leave_requests'),
      detail: t('parentHome.leave_pending', { dates }),
    });
  }
  return list.slice(0, 5);
});

// ── Latest announcements ─────────────────────────────────────────────────────
const news = ref<Announcement[] | null>(null);

onMounted(async () => {
  parentRepository.getAnnouncementPage({ page: 1, limit: 3 })
    .then((res) => { news.value = res?.items ?? []; })
    .catch(() => { news.value = []; });

  await parentStore.fetchChildren();
  await Promise.all([
    ...parentStore.children.map(async (child) => {
      const id = child.studentId;
      await Promise.all([
        parentRepository.getChildAttendance(id).then((res) => { days[id] = res.data ?? []; }).catch(() => { days[id] = []; }),
        walletOn.value
          ? parentRepository.getChildWallet(id).then((res) => { balances[id] = Number(res.data?.balance ?? 0); }).catch(() => { balances[id] = 0; })
          : Promise.resolve(),
        parentRepository.getChildInvoices(id).then((list) => { invoices[id] = list; }).catch(() => { invoices[id] = []; }),
        modulesStore.pageEnabled('/parent/assignments')
          ? parentRepository.getChildAssignments(id).then((list) => { assignments[id] = list; }).catch(() => { assignments[id] = []; })
          : Promise.resolve(),
      ]);
    }),
    parentRepository.getAllLeaveRequestPage({ page: 1, limit: 20 })
      .then((res) => { pendingLeaves.value = (res?.items ?? []).filter((l) => l.status === 'pending'); })
      .catch(() => { pendingLeaves.value = []; }),
  ]);
  todosLoaded.value = true;
});
</script>
