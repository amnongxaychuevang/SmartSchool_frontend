<template>
  <div class="flex flex-col gap-5">
    <div class="w-full sm:w-96">
      <StudentPicker
        :key="pickerKey"
        v-model="selectedStudentId"
        input-id="conduct-student"
        :initial-label="initialLabel"
        :aria-label="$t('behavior.select_student_score')"
        @update:model-value="onPick"
      />
    </div>

    <div v-if="loading" class="panel py-12 flex justify-center"><LoadingSpinner /></div>

    <EmptyState
      v-else-if="!profile"
      :title="$t('behavior.select_student_score')"
      :description="$t('behavior.scores_hint')"
    />

    <template v-else>
      <!-- Student + score -->
      <section class="panel p-5 flex flex-wrap items-center justify-between gap-5">
        <div class="flex items-center gap-4 min-w-0">
          <PersonAvatar :name="studentName(profile.student)" :photo-url="profile.student.photoUrl" size="lg" />
          <div class="min-w-0">
            <h3 class="text-lg font-bold text-ink truncate">{{ studentName(profile.student) }}</h3>
            <p class="text-sm text-ink-muted font-mono tnum">{{ profile.student.studentCode }}</p>
          </div>
        </div>
        <div class="flex items-center gap-6">
          <div class="text-right">
            <p class="text-xs text-ink-muted">{{ $t('behavior.merits') }}</p>
            <p class="text-lg font-bold tnum text-success">+{{ f.number(profile.summary.totalMerits) }}</p>
          </div>
          <div class="text-right">
            <p class="text-xs text-ink-muted">{{ $t('behavior.demerits') }}</p>
            <p class="text-lg font-bold tnum text-danger">-{{ f.number(profile.summary.totalDemerits) }}</p>
          </div>
          <div class="pl-6 border-l border-line text-right">
            <p class="text-xs text-ink-muted mb-1">
              {{ $t('behavior.conduct_score') }}
              <span class="text-ink-subtle">({{ $t('behavior.base_score', { n: profile.summary.baseScore }) }})</span>
            </p>
            <div class="flex items-center gap-3">
              <StatusBadge :status="profile.summary.rating" :tone="ratingTone(profile.summary.rating)" :label="$t(`behavior.rating_${profile.summary.rating}`)" />
              <p class="text-3xl font-extrabold text-primary tnum leading-none">{{ profile.summary.finalScore }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Timeline -->
      <section class="panel overflow-hidden">
        <div class="px-5 py-3 border-b border-line">
          <h4 class="font-bold text-sm text-ink">{{ $t('behavior.incident_timeline') }}</h4>
        </div>
        <div class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-12 text-center">#</th>
                <th>{{ $t('behavior.col_date') }}</th>
                <th>{{ $t('behavior.col_type') }}</th>
                <th>{{ $t('behavior.col_title') }}</th>
                <th>{{ $t('behavior.category') }}</th>
                <th>{{ $t('behavior.col_action') }}</th>
                <th class="text-right">{{ $t('behavior.col_points') }}</th>
              </tr>
            </thead>
            <tbody>
              <EmptyRow v-if="!timeline.length" :colspan="7" :title="$t('behavior.empty_timeline')" />
              <tr v-for="(rec, i) in timeline" :key="rec.recordId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                <td class="text-sm tnum text-ink whitespace-nowrap">{{ f.date(rec.incidentDate) }}</td>
                <td class="whitespace-nowrap">
                  <StatusBadge :status="rec.type" :tone="typeTone(rec.type)" :label="rec.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit')" />
                </td>
                <td class="max-w-[280px]">
                  <p class="font-medium text-sm text-ink truncate">{{ pick(rec.titleLo, rec.titleEn) }}</p>
                  <p v-if="rec.description" class="text-xs text-ink-muted truncate">{{ rec.description }}</p>
                </td>
                <td class="text-sm text-ink-muted whitespace-nowrap">{{ rec.category ? pick(rec.category.nameLo, rec.category.nameEn) : '—' }}</td>
                <td class="text-sm text-ink-muted max-w-[200px] truncate">{{ rec.actionTaken || '—' }}</td>
                <td class="text-right whitespace-nowrap">
                  <span class="font-bold text-sm tnum" :class="pointsClass(rec.type)">{{ signedPoints(rec.type, rec.points) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import StudentPicker from '../../../components/StudentPicker.vue';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.behaviorScores') });
const apiClient = useApiClient();
const route = useRoute();
const router = useRouter();
const f = useFormat();
const { pick, studentName, signedPoints, pointsClass, typeTone } = useBehavior();

const selectedStudentId = ref<number | null>(null);
const profile = ref<any>(null);
const loading = ref(false);
// Opened from a record (?studentId=), the picker shows that student's name.
const initialLabel = ref('');
const pickerKey = ref(0);

const timeline = computed<any[]>(() => profile.value?.records ?? []);

const ratingTone = (rating: string) => {
  switch (rating) {
    case 'excellent': return 'success';
    case 'good': return 'info';
    case 'fair': return 'warning';
    default: return 'danger';
  }
};

async function load(studentId: number | null) {
  if (!studentId) {
    profile.value = null;
    return;
  }
  loading.value = true;
  try {
    const res = await apiClient<any>(`${API_ENDPOINTS.behavior.students}/${studentId}`, { method: 'GET' });
    profile.value = res?.data ?? null;
  } catch (err) {
    console.error('Error loading conduct score:', err);
    profile.value = null;
  } finally {
    loading.value = false;
  }
}

function onPick(studentId: number | null) {
  router.replace({ query: studentId ? { studentId: String(studentId) } : {} });
  load(studentId);
}

onMounted(async () => {
  const id = Number(route.query.studentId);
  if (!id) return;
  selectedStudentId.value = id;
  await load(id);
  if (profile.value) {
    initialLabel.value = `${studentName(profile.value.student)} · ${profile.value.student.studentCode}`;
    pickerKey.value++;
  }
});
</script>
