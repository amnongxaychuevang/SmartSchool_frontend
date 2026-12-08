<template>
  <div class="flex flex-col gap-4" :class="isApp && open && rows.length ? 'pb-20' : ''">
    <!-- Two views on one page (the URL keeps which):
         - the day: this teacher's lessons, still to do on top, checked ones folded below;
         - a register: one lesson (?period=).
         The day's own status comes from the gate (card taps, leave, the cut-off); teachers
         only take lesson registers. Once saved, a lesson shows as checked and the next
         lesson (or teacher) starts a fresh one. -->
    <h1 class="page-title text-2xl font-bold text-ink">{{ $t('teacherPortal.class_attendance') }}</h1>

    <!-- ============ THE DAY ============ -->
    <template v-if="!open">
      <div class="flex items-center gap-2">
        <DateInput v-model="date" class="w-52" :max="today" :aria-label="$t('common.date')" />
      </div>

      <LoadingSpinner v-if="dayLoading && !day" class="py-12" />
      <template v-else-if="day">
        <div v-if="!dayCount" class="panel">
          <EmptyState icon="calendar" :title="$t('period_att.no_lessons')" />
        </div>
        <div v-else-if="allDone" class="panel p-4 border-l-4 border-l-success flex items-center gap-3">
          <span class="h-10 w-10 shrink-0 rounded-full bg-success-soft text-success grid place-items-center" aria-hidden="true">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          </span>
          <span class="min-w-0">
            <span class="block font-semibold text-ink">{{ $t('period_att.all_done') }}</span>
            <span class="block text-xs text-ink-muted">{{ $t('period_att.all_done_hint') }}</span>
          </span>
        </div>


        <section v-if="day.todo.length" class="flex flex-col gap-2.5">
          <h2 class="text-sm font-bold text-ink px-0.5">{{ $t('period_att.lessons_title') }}</h2>
          <div class="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            <button
              v-for="p in day.todo"
              :key="p.scheduleId"
              type="button"
              class="panel text-left p-3.5 border-l-4 flex items-start gap-3 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]"
              :class="[ACCENT[p.state], p.state === 'later' ? 'opacity-70' : '']"
              @click="openPeriod(p.scheduleId)"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-[13px] font-bold tnum text-primary-ink whitespace-nowrap">{{ hhmm(p.startTime) }} – {{ hhmm(p.endTime) }}</span>
                <span class="block mt-0.5 font-semibold text-[15px] text-ink leading-snug">{{ subjectName(p.subject) }}</span>
                <span class="block mt-0.5 text-xs text-ink-muted">{{ className(p.class) }}</span>
              </span>
              <span class="shrink-0 flex flex-col items-end gap-1.5 self-stretch justify-between">
                <RegisterState :state="p.state" />
                <span v-if="p.roomNumber" class="max-w-[9rem] truncate text-xs text-ink-muted text-right">{{ $t('week_schedule.room', { room: p.roomNumber }) }}</span>
                <span class="text-xs tnum text-right text-ink-subtle">{{ $t('period_att.students_n', { n: p.studentCount }) }}</span>
              </span>
            </button>
          </div>
        </section>

        <!-- Done: folded away, still open to correct a register -->
        <section v-if="doneCount" class="panel overflow-hidden">
          <button
            type="button"
            class="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]"
            :aria-expanded="showDone"
            @click="showDone = !showDone"
          >
            <span class="flex items-center gap-2 text-sm font-bold text-ink">
              {{ $t('period_att.done_title') }}
              <span class="rounded-full bg-success-soft text-success px-2 py-0.5 text-[11px] font-semibold tnum">{{ doneCount }}</span>
            </span>
            <svg class="h-4 w-4 text-ink-subtle transition-transform" :class="showDone ? 'rotate-180' : ''" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
          <ul v-if="showDone" class="divide-y divide-line border-t border-line">
            <li v-for="p in day.done" :key="p.scheduleId">
              <button type="button" class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]" @click="openPeriod(p.scheduleId)">
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-semibold text-ink truncate"><span class="tnum text-primary-ink">{{ hhmm(p.startTime) }}–{{ hhmm(p.endTime) }}</span> · {{ subjectName(p.subject) }} · {{ className(p.class) }}</span>
                  <span class="block text-xs text-ink-muted tnum">{{ p.checked ? summaryText(p.checked) : '' }}</span>
                </span>
                <span class="shrink-0 text-xs font-semibold text-primary-ink">{{ $t('common.edit') }}</span>
              </button>
            </li>
          </ul>
        </section>
      </template>
    </template>

    <!-- ============ A REGISTER ============ -->
    <template v-else>
      <section class="panel p-3.5 lg:p-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div class="flex items-start gap-2 min-w-0 flex-1">
          <BackButton class="shrink-0 -ml-1" @click="close" />
          <div class="min-w-0">
            <p class="text-[13px] font-bold tnum text-primary-ink">
              <template v-if="register">{{ hhmm(register.startTime) }} – {{ hhmm(register.endTime) }} · </template>{{ fmt.dateLong(date) }}
            </p>
            <p class="font-bold text-ink text-base lg:text-lg leading-snug">{{ register?.title }}</p>
            <p class="text-xs text-ink-muted">{{ register?.subtitle }}</p>
          </div>
        </div>
        <div v-if="rows.length" class="flex flex-wrap items-center gap-2">
          <span v-if="register?.checkedAt" class="inline-flex items-center gap-1 rounded-full bg-success-soft text-success px-2.5 py-1 text-[11px] font-semibold">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
            {{ $t('period_att.checked_at', { time: fmt.time(register.checkedAt) }) }}
          </span>
          <span class="text-xs text-ink-muted tnum">{{ summaryText(liveSummary) }}</span>
          <button type="button" class="btn-secondary !min-h-8 !px-3 text-xs" @click="allPresent">{{ $t('period_att.all_present') }}</button>
          <button v-if="!isApp" type="button" class="btn-primary !min-h-9" :disabled="saving || (!dirty && !!register?.checkedAt)" @click="save">
            <span v-if="saving" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            {{ register?.checkedAt ? $t('period_att.save_changes') : $t('teacherPortal.save_attendance') }}
          </button>
        </div>
      </section>

      <LoadingSpinner v-if="registerLoading" class="py-12" />
      <div v-else-if="!rows.length" class="panel">
        <EmptyState icon="users" :title="$t('teacherPortal.no_students_in_class')" />
      </div>

      <!-- Computers: a table with the four statuses as buttons -->
      <section v-else-if="!isApp" class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table w-full">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('teacherPortal.student_name') }}</th>
                <th>{{ $t('period_att.col_gate') }}</th>
                <th class="text-right">{{ $t('teacherPortal.status') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, i) in rows" :key="s.studentId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                <td>
                  <div class="flex items-center gap-3">
                    <PersonAvatar :name="studentName(s)" :photo-url="s.photoUrl" size="sm" />
                    <div class="leading-tight">
                      <p class="text-sm font-medium text-ink whitespace-nowrap">{{ studentName(s) }}</p>
                      <p class="text-[11px] text-ink-subtle font-mono mt-0.5">{{ s.studentCode }}</p>
                    </div>
                  </div>
                </td>
                <td class="text-xs text-ink-muted tnum whitespace-nowrap">
                  <span v-if="dayNote(s)" :class="dayNote(s)!.cls" class="rounded-full px-2 py-0.5 text-[11px] font-semibold">{{ dayNote(s)!.label }}</span>
                  <template v-else>{{ gateText(s) }}</template>
                </td>
                <td class="text-right">
                  <StatusPicker v-model="marks[s.studentId]" :label="studentName(s)" class="w-[22rem] ml-auto" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Phones/tablets: one compact card per student -->
      <template v-else>
        <ul class="flex flex-col gap-2">
          <li v-for="s in rows" :key="s.studentId" class="panel p-3 flex flex-col gap-2.5">
            <div class="flex items-center gap-3">
              <PersonAvatar :name="studentName(s)" :photo-url="s.photoUrl" size="sm" />
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink truncate">{{ studentName(s) }}</p>
                <p class="text-[11px] text-ink-subtle tnum truncate">
                  <span class="font-mono">{{ s.studentCode }}</span><template v-if="!dayNote(s) && gateText(s) !== '—'"> · {{ gateText(s) }}</template>
                </p>
              </div>
              <span v-if="dayNote(s)" :class="dayNote(s)!.cls" class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold">{{ dayNote(s)!.label }}</span>
            </div>
            <StatusPicker v-model="marks[s.studentId]" :label="studentName(s)" />
          </li>
        </ul>

        <!-- Save stays above the tab bar -->
        <div class="fixed inset-x-0 bottom-[var(--tabbar-h)] z-30 bg-surface/95 backdrop-blur border-t border-line px-4 py-2.5">
          <button type="button" class="btn-primary w-full" :disabled="saving || (!dirty && !!register?.checkedAt)" @click="save">
            <span v-if="saving" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            {{ register?.checkedAt ? $t('period_att.save_changes') : $t('teacherPortal.save_attendance') }}
          </button>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { teacherRepository, type AttendanceStatus, type PeriodDay, type RegisterStudent, type RegisterSummary } from '../../infrastructure/api/TeacherRepository';
import { useAppMode } from '../../composables/useAppMode';
import { schoolToday } from '../../utils/schoolDate';
import StatusPicker from '../../components/attendance/StatusPicker.vue';
import RegisterState, { type RegisterCardState } from '../../components/attendance/RegisterState.vue';

definePageMeta({ layout: 'teacher' });

const { t, locale } = useI18n();
const fmt = useFormat();
const dialog = useDialog();
const toast = useToast();
const route = useRoute();
const router = useRouter();
const isApp = useAppMode();
useHead({ title: computed(() => `${t('teacherPortal.class_attendance')} — Teacher Portal`) });

const ACCENT: Record<RegisterCardState, string> = {
  checked: 'border-l-success',
  now: 'border-l-primary',
  missing: 'border-l-warning',
  later: 'border-l-line',
};

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const className = (c: { classNameLo: string; classNameEn: string }) => pick(c.classNameLo, c.classNameEn);
const subjectName = (s: { subjectNameLo: string; subjectNameEn: string }) => pick(s.subjectNameLo, s.subjectNameEn);
const studentName = (s: RegisterStudent) => pick(s.fullNameLo, s.fullNameEn);
const hhmm = (time: string) => String(time).slice(11, 16);
const summaryText = (s: Pick<RegisterSummary, 'present' | 'absent' | 'late' | 'excused'>) => t('period_att.summary', s);

// ── The day ──
const today = schoolToday();
const date = ref(typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date) ? route.query.date : today);
const isToday = computed(() => date.value === today);
const day = ref<PeriodDay | null>(null);
const showDone = ref(false);
const doneCount = computed(() => day.value?.done.length ?? 0);
const todoCount = computed(() => day.value?.todo.length ?? 0);
const dayCount = computed(() => doneCount.value + todoCount.value);
const allDone = computed(() => dayCount.value > 0 && todoCount.value === 0);
const dayLoading = ref(false);

// The server works out each register's state; refresh the day every minute so
// "teaching now" moves on while the page stays open.
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => { timer = setInterval(() => { if (isToday.value && !open.value && !dayLoading.value) loadDay(); }, 60_000); });
onBeforeUnmount(() => clearInterval(timer));

let autoOpened = false;
async function loadDay() {
  dayLoading.value = true;
  try {
    day.value = await teacherRepository.getPeriodDay(date.value);
    // Today, landing on the page: open the lesson being taught now if its register isn't taken yet.
    if (!autoOpened && isToday.value && !open.value) {
      autoOpened = true;
      if (day.value.current) router.replace({ query: { ...route.query, period: String(day.value.current) } });
    }
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    dayLoading.value = false;
  }
}
watch(date, () => {
  autoOpened = true;
  router.replace({ query: { ...route.query, date: date.value === today ? undefined : date.value } });
  loadDay();
});

// ── A register ──
const open = computed<{ scheduleId: number } | null>(() => {
  const period = Number(route.query.period);
  return period > 0 ? { scheduleId: period } : null;
});
// Opened by a tap here (so "back" is a history step) rather than by a link or on landing.
let pushed = false;
const openPeriod = (scheduleId: number) => { pushed = true; router.push({ query: { ...route.query, period: String(scheduleId) } }); };
function close() {
  if (pushed) { pushed = false; router.back(); return; }
  const { period: _p, ...rest } = route.query;
  router.replace({ query: rest });
}

const register = ref<{ title: string; subtitle: string; startTime: string; endTime: string; checkedAt: string | null } | null>(null);
const rows = ref<RegisterStudent[]>([]);
const marks = ref<Record<number, AttendanceStatus>>({});
const initial = ref('');
const registerLoading = ref(false);
const saving = ref(false);
const dirty = computed(() => JSON.stringify(marks.value) !== initial.value);

const liveSummary = computed(() => {
  const out = { present: 0, absent: 0, late: 0, excused: 0 };
  for (const s of Object.values(marks.value)) out[s] += 1;
  return out;
});

function setRows(students: RegisterStudent[]) {
  rows.value = students;
  marks.value = Object.fromEntries(students.map((s) => [s.studentId, s.status]));
  initial.value = JSON.stringify(marks.value);
}

async function loadRegister() {
  const o = open.value;
  if (!o) return;
  registerLoading.value = true;
  rows.value = [];
  try {
    const r = await teacherRepository.getPeriod(o.scheduleId, date.value);
    const card = [...(day.value?.done ?? []), ...(day.value?.todo ?? [])].find((p) => p.scheduleId === o.scheduleId);
    register.value = {
      title: subjectName(r.period.subject),
      subtitle: [className(r.period.class), r.period.roomNumber ? t('week_schedule.room', { room: r.period.roomNumber }) : ''].filter(Boolean).join(' · '),
      startTime: r.period.startTime,
      endTime: r.period.endTime,
      checkedAt: r.checked ? (card?.checked?.at ?? new Date().toISOString()) : null,
    };
    setRows(r.students);
  } catch (err) {
    dialog.error(getErrorMessage(err));
    close();
  } finally {
    registerLoading.value = false;
  }
}
watch(open, (o) => { if (o) loadRegister(); else loadDay(); });

const allPresent = () => {
  // Anyone on leave for the day stays on leave.
  for (const s of rows.value) marks.value[s.studentId] = s.day?.status === 'excused' ? 'excused' : 'present';
};

async function save() {
  const o = open.value;
  if (!o) return;
  saving.value = true;
  try {
    const records = rows.value.map((s) => ({ studentId: s.studentId, status: marks.value[s.studentId] ?? 'present' }));
    await teacherRepository.savePeriod(o.scheduleId, date.value, records);
    toast.success(t('period_att.saved'));
    close();
  } catch (err) {
    dialog.error(getErrorMessage(err, t('teacherPortal.attendance_save_failed')));
  } finally {
    saving.value = false;
  }
}

// What the day says about a student, shown next to their name: away all day, or the gate times.
const dayNote = (s: RegisterStudent) => {
  if (!s.day) return null;
  if (s.day.status === 'excused') return { label: t('period_att.day_excused'), cls: 'bg-primary-soft text-primary-ink' };
  // Marked absent by the cut-off for want of a tap: may have forgotten the card.
  if (s.day.status === 'absent' && s.day.source === 'auto') return { label: t('period_att.day_no_tap'), cls: 'bg-warning-soft text-warning' };
  if (s.day.status === 'absent') return { label: t('period_att.day_absent'), cls: 'bg-danger-soft text-danger' };
  return null;
};
const gateText = (s: RegisterStudent) => {
  if (!s.day?.firstCheckIn) return '—';
  const inAt = t('period_att.gate_in', { time: fmt.time(s.day.firstCheckIn) });
  return s.day.lastCheckOut ? `${inAt} · ${t('period_att.gate_out', { time: fmt.time(s.day.lastCheckOut) })}` : inAt;
};

onMounted(async () => {
  await loadDay();
  if (open.value) loadRegister();
});
</script>
