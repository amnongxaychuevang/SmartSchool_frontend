<template>
  <div class="flex flex-col gap-4">
    <!-- Filters: search first, then which child -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('parent_assignments.search_ph')" :aria-label="$t('parent_assignments.search_ph')" />
      <ChildSelect v-model="selectedChildId" @change="loadChild" />
    </div>

    <p v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ loadError }}</p>
    <LoadingSpinner v-if="loading" />

    <template v-else-if="selectedChildId">
      <div v-if="!filtered.length" class="panel">
        <EmptyState :icon="search ? 'search' : 'document'" :title="search ? $t('common.empty') : $t('assignments.empty')" />
      </div>

      <!-- Computers: a table, coming due first -->
      <section v-else-if="!isApp" class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('assignments.col_title') }}</th>
                <th>{{ $t('assignments.col_subject') }}</th>
                <th>{{ $t('assignments.col_by') }}</th>
                <th>{{ $t('assignments.col_due') }}</th>
                <th>{{ $t('parent_assignments.col_status') }}</th>
                <th>{{ $t('assignments.score') }}</th>
                <th class="text-right">{{ $t('assignments.col_actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(a, i) in sorted" :key="a.assignmentId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                <td class="max-w-xs">
                  <p class="text-sm font-semibold whitespace-normal">{{ a.title }}</p>
                  <p v-if="a.description" class="text-xs text-ink-muted whitespace-normal line-clamp-2" :title="a.description">{{ a.description }}</p>
                </td>
                <td class="whitespace-nowrap text-sm">{{ a.subject ? pick(a.subject.subjectNameLo, a.subject.subjectNameEn) : $t('assignments.no_subject') }}</td>
                <td class="whitespace-nowrap text-sm text-ink-muted">{{ a.creator ? pick(a.creator.fullNameLo, a.creator.fullNameEn) : '—' }}</td>
                <td class="whitespace-nowrap">
                  <p class="text-sm tnum">{{ fmt.date(a.dueDate) }}</p>
                  <p class="text-xs" :class="dueTone(a)">{{ dueLabel(a.dueDate) }}</p>
                </td>
                <td class="whitespace-nowrap"><span :class="statusBadge(a)">{{ statusText(a) }}</span></td>
                <td class="whitespace-nowrap text-sm tnum">
                  <template v-if="a.mySubmission?.status === 'graded'"><span class="font-bold text-success">{{ a.mySubmission.score }}/{{ a.mySubmission.maxScore || 100 }}</span></template>
                  <span v-else class="text-ink-subtle">—</span>
                </td>
                <td class="text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-2">
                    <a v-if="a.mySubmission" :href="mediaUrl(a.mySubmission.fileUrl) || undefined" target="_blank" rel="noopener" class="text-xs font-medium text-primary hover:underline">{{ $t('assignments.view_file') }}</a>
                    <button type="button" class="btn-secondary text-xs px-3 min-h-8" :disabled="uploadingId === a.assignmentId" @click="triggerUpload(a)">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      {{ uploadingId === a.assignmentId ? $t('common.loading') : (a.mySubmission ? $t('assignments.resubmit') : $t('assignments.submit_homework')) }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Phones/tablets: cards, coming due first -->
      <ul v-else class="flex flex-col gap-2.5">
        <li v-for="a in sorted" :key="a.assignmentId" class="panel p-4 flex flex-col gap-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-ink">{{ a.title }}</p>
              <p class="text-xs text-ink-muted mt-0.5">
                {{ a.subject ? pick(a.subject.subjectNameLo, a.subject.subjectNameEn) : $t('assignments.no_subject') }}<template v-if="a.creator"> · {{ pick(a.creator.fullNameLo, a.creator.fullNameEn) }}</template>
              </p>
            </div>
            <span class="shrink-0" :class="statusBadge(a)">{{ statusText(a) }}</span>
          </div>
          <p v-if="a.description" class="text-sm text-ink-muted whitespace-pre-line">{{ a.description }}</p>
          <div class="flex items-center justify-between gap-3 text-xs">
            <span class="tnum"><span class="font-semibold text-ink">{{ fmt.date(a.dueDate) }}</span> · <span :class="dueTone(a)">{{ dueLabel(a.dueDate) }}</span></span>
            <span v-if="a.mySubmission?.status === 'graded'" class="font-bold text-success tnum">{{ a.mySubmission.score }}/{{ a.mySubmission.maxScore || 100 }}</span>
          </div>
          <p v-if="a.mySubmission?.feedback" class="text-xs text-ink-muted italic">“{{ a.mySubmission.feedback }}”</p>
          <div class="flex items-center gap-2">
            <a v-if="a.mySubmission" :href="mediaUrl(a.mySubmission.fileUrl) || undefined" target="_blank" rel="noopener" class="btn-secondary flex-1 text-xs">{{ a.mySubmission.fileName || $t('assignments.view_file') }}</a>
            <button type="button" class="btn-primary flex-1 text-xs" :disabled="uploadingId === a.assignmentId" @click="triggerUpload(a)">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              {{ uploadingId === a.assignmentId ? $t('common.loading') : (a.mySubmission ? $t('assignments.resubmit') : $t('assignments.submit_homework')) }}
            </button>
          </div>
        </li>
      </ul>
    </template>

    <!-- Hidden file input for homework upload -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/*,application/pdf"
      class="hidden"
      @change="handleFileChange"
    >
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import ChildSelect from '../../components/ChildSelect.vue';
import { useAppMode } from '../../composables/useAppMode';
import LoadingSpinner from '../../components/LoadingSpinner.vue';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository, type ChildAssignment } from '../../infrastructure/api/ParentRepository';

definePageMeta({ layout: 'parent' });

const { t, locale } = useI18n();
const fmt = useFormat();
const dialog = useDialog();
const toast = useToast();
const mediaUrl = useMediaUrl();
useHead({ title: () => `${t('assignments.title')} — ${t('parentPortal.title')}` });

const parentStore = useParentStore();
const selectedChildId = ref<number | null>(null);
const assignments = ref<ChildAssignment[]>([]);
const loading = ref(true);
const loadError = ref('');

const fileInputRef = ref<HTMLInputElement | null>(null);
const targetAssignment = ref<ChildAssignment | null>(null);
const uploadingId = ref<number | null>(null);

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';

const daysLeft = (due: string) => {
  const d = new Date(due.slice(0, 10) + 'T00:00:00');
  return Math.round((d.getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
};
const dueLabel = (due: string) => {
  const n = daysLeft(due);
  if (n < 0) return t('assignments.overdue_by', { count: -n });
  if (n === 0) return t('assignments.due_today');
  return t('assignments.due_in', { count: n });
};
const isApp = useAppMode();
const search = ref('');

// Search over title, subject and teacher (the whole list is loaded, so this is local).
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return assignments.value;
  return assignments.value.filter((a) => [a.title, a.description, a.subject?.subjectNameLo, a.subject?.subjectNameEn, a.creator?.fullNameLo, a.creator?.fullNameEn]
    .filter(Boolean).join(' ').toLowerCase().includes(q));
});
// Coming due first (soonest at the top), then past ones (latest first).
const sorted = computed(() => {
  const upcoming = filtered.value.filter((a) => daysLeft(a.dueDate) >= 0).sort((x, y) => x.dueDate.localeCompare(y.dueDate));
  const past = filtered.value.filter((a) => daysLeft(a.dueDate) < 0).sort((x, y) => y.dueDate.localeCompare(x.dueDate));
  return [...upcoming, ...past];
});

const dueTone = (a: ChildAssignment) => {
  const n = daysLeft(a.dueDate);
  if (n < 0) return a.mySubmission ? 'text-ink-subtle' : 'text-danger';
  return n <= 1 && !a.mySubmission ? 'text-danger font-semibold' : 'text-ink-muted';
};
const statusText = (a: ChildAssignment) => (a.mySubmission ? t(`assignments.${a.mySubmission.status}`) : t('assignments.not_submitted'));
const STATUS_BADGE: Record<string, string> = { graded: 'badge-success', submitted: 'badge-info', late: 'badge-warning' };
const statusBadge = (a: ChildAssignment) => (a.mySubmission ? STATUS_BADGE[a.mySubmission.status] : undefined) ?? 'badge-neutral';

async function loadChild() {
  if (!selectedChildId.value) return;
  loadError.value = '';
  try {
    assignments.value = await parentRepository.getChildAssignments(selectedChildId.value);
  } catch (err) {
    loadError.value = getErrorMessage(err);
  }
}

function triggerUpload(a: ChildAssignment) {
  targetAssignment.value = a;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
    fileInputRef.value.click();
  }
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || !targetAssignment.value || !selectedChildId.value) return;

  // Validate size (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    dialog.error(t('parent_assignments.file_too_big'));
    return;
  }

  const assignmentId = targetAssignment.value.assignmentId;
  uploadingId.value = assignmentId;

  try {
    await parentRepository.submitAssignment(assignmentId, selectedChildId.value, file);
    toast.success(t('toast.submitted', { name: t('entity.homework') }));
    await loadChild();
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    uploadingId.value = null;
    targetAssignment.value = null;
  }
}

onMounted(async () => {
  try {
    await parentStore.fetchChildren();
    selectedChildId.value = parentStore.children[0]?.studentId ?? null;
    await loadChild();
  } catch (err) {
    loadError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
});
</script>
