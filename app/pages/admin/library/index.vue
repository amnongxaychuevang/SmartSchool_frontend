<template>
  <div class="flex flex-col gap-5">
    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard :title="$t('library.total_titles')" :value="f.number(overview.totalTitles)" color-class="bg-primary">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('library.total_copies')" :value="f.number(overview.totalCopies)" color-class="bg-ink-muted">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('library.active_loans')" :value="f.number(overview.activeLoans)" color-class="bg-success">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('library.overdue_loans')" :value="f.number(overview.overdueLoans)" color-class="bg-danger">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </template>
      </StatCard>
    </div>

    <!-- Borrow desk -->
    <section class="panel p-5 flex flex-col gap-5">
      <div>
        <h3 class="font-bold text-base text-ink">{{ $t('library.terminal_title') }}</h3>
        <p class="text-xs text-ink-muted">{{ $t('library.terminal_subtitle') }}</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- 1. Who borrows -->
        <div class="p-4 rounded-lg border border-line bg-surface-2/40 flex flex-col gap-4">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-full bg-primary text-white font-bold text-xs flex items-center justify-center">1</span>
            <h4 class="font-bold text-sm text-ink">{{ $t('library.step_borrower') }}</h4>
          </div>

          <FormField v-slot="{ id }" :label="$t('library.step_borrower_card')">
            <input
              :id="id"
              v-model.trim="borrowForm.cardUid"
              type="text"
              class="input-field"
              autocomplete="off"
              :placeholder="$t('library.card_ph')"
              @keydown="onCardKey"
              @keydown.enter.prevent="canBorrow && submitBorrow()"
            >
          </FormField>

          <div class="flex items-center gap-2">
            <div class="flex-1 border-t border-line" />
            <span class="text-[11px] text-ink-muted uppercase">{{ $t('library.or_manual_student') }}</span>
            <div class="flex-1 border-t border-line" />
          </div>

          <FormField :label="$t('library.col_student')" for="borrow-student">
            <StudentPicker :key="pickerKey" v-model="borrowForm.studentId" input-id="borrow-student" />
          </FormField>
        </div>

        <!-- 2. Which book -->
        <div class="p-4 rounded-lg border border-line bg-surface-2/40 flex flex-col gap-4">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-full bg-primary text-white font-bold text-xs flex items-center justify-center">2</span>
            <h4 class="font-bold text-sm text-ink">{{ $t('library.step_book') }}</h4>
          </div>

          <FormField v-slot="{ id }" :label="$t('library.select_book')" required>
            <BookPicker :key="pickerKey" v-model="borrowForm.bookId" :input-id="id" />
          </FormField>

          <div class="grid grid-cols-2 gap-3">
            <FormField v-slot="{ id }" :label="$t('library.loan_duration')">
              <input :id="id" v-model.number="borrowForm.days" type="number" min="1" max="60" class="input-field">
            </FormField>
            <FormField v-slot="{ id }" :label="$t('library.notes')">
              <input :id="id" v-model.trim="borrowForm.notes" type="text" maxlength="255" class="input-field" :placeholder="$t('library.notes_ph')">
            </FormField>
          </div>

          <p
            v-if="borrowFeedback"
            :role="borrowFeedback.ok ? 'status' : 'alert'"
            class="p-3 rounded-lg border text-sm font-semibold"
            :class="borrowFeedback.ok ? 'bg-success-soft border-success-line text-success' : 'bg-danger-soft border-danger-line text-danger'"
          >
            {{ borrowFeedback.text }}
          </p>

          <button type="button" class="btn-primary mt-auto w-full" :disabled="!canBorrow" @click="submitBorrow">
            {{ borrowing ? $t('common.loading') : $t('library.confirm_borrow') }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import StudentPicker from '../../../components/StudentPicker.vue';
import BookPicker from '../../../components/BookPicker.vue';
import { applyScannerKey } from '../../../utils/scannerKeys';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.libraryDesk') });
const apiClient = useApiClient();
const f = useFormat();
const { formatDate, libraryError } = useLibrary();

const overview = ref({ totalTitles: 0, totalCopies: 0, activeLoans: 0, overdueLoans: 0 });

const fetchOverview = async () => {
  try {
    const res = await apiClient<any>(API_ENDPOINTS.library.overview);
    overview.value = res.data;
  } catch (err) {
    console.error('Error fetching library overview:', err);
  }
};

// ── Borrow desk ──
const borrowing = ref(false);
const borrowFeedback = ref<{ ok: boolean; text: string } | null>(null);
/** Changing it remounts the student and book pickers, clearing what they show. */
const pickerKey = ref(0);
// Default loan period for a new borrow (the librarian can change it per loan).
const DEFAULT_LOAN_DAYS = 5;
const borrowForm = reactive({
  cardUid: '',
  studentId: null as number | null,
  bookId: undefined as number | undefined,
  days: DEFAULT_LOAN_DAYS,
  notes: '',
});

const canBorrow = computed(() => !borrowing.value && !!borrowForm.bookId && (!!borrowForm.studentId || !!borrowForm.cardUid));

// USB card readers type through the Windows layout; read the physical keys so a Lao layout still works.
function onCardKey(event: KeyboardEvent) {
  if (event.key === 'Enter') return;
  const next = applyScannerKey(event, borrowForm.cardUid);
  if (next !== null) borrowForm.cardUid = next;
}

const submitBorrow = async () => {
  if (!canBorrow.value) return;
  borrowing.value = true;
  borrowFeedback.value = null;
  try {
    // Send only the borrower given: a picked student wins over a card.
    const body = {
      ...(borrowForm.studentId ? { studentId: borrowForm.studentId } : { cardUid: borrowForm.cardUid }),
      bookId: borrowForm.bookId,
      days: borrowForm.days || DEFAULT_LOAN_DAYS,
      ...(borrowForm.notes ? { notes: borrowForm.notes } : {}),
    };
    const res = await apiClient<any>(API_ENDPOINTS.library.borrow, { method: 'POST', body });
    const loan = res.data.loan;
    borrowFeedback.value = { ok: true, text: t('library.borrow_success', { date: loan?.dueDate ? formatDate(loan.dueDate) : '' }) };
    borrowForm.cardUid = '';
    borrowForm.studentId = null;
    borrowForm.bookId = undefined;
    borrowForm.notes = '';
    borrowForm.days = DEFAULT_LOAN_DAYS;
    pickerKey.value += 1;
    await fetchOverview();
  } catch (err) {
    borrowFeedback.value = { ok: false, text: libraryError(err) };
  } finally {
    borrowing.value = false;
  }
};

onMounted(fetchOverview);
</script>
