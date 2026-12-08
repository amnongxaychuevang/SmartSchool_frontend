<template>
  <div class="flex flex-col gap-4">
    <!-- Filters: search first, then which child; the report card on the right -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('parent_grades.search_ph')" :aria-label="$t('parent_grades.search_ph')" />
      <ChildSelect v-model="selectedChildId" @change="loadGrades" />
      <!-- Phones: a document icon on the right of the app bar; computers: this button -->
      <AppBarAction
        v-if="selectedChildId"
        class="lg:ml-auto"
        icon="document"
        :to="`/parent/report-card/${selectedChildId}`"
        :label="$t('report_card.document_title')"
      />
    </div>

    <LoadingSpinner v-if="parentStore.loadingGrades" class="py-12" />

    <div v-else-if="!filtered.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'document'" :title="search ? $t('common.empty') : $t('parentPortal.no_grades')" />
    </div>

    <!-- Computers: a table -->
    <section v-else-if="!isApp" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('parentPortal.subject') }}</th>
              <th>{{ $t('parent_grades.col_type') }}</th>
              <th>{{ $t('parent_grades.col_term') }}</th>
              <th>{{ $t('parentPortal.class') }}</th>
              <th>{{ $t('parent_grades.col_date') }}</th>
              <th class="text-right">{{ $t('parentPortal.score') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(g, i) in filtered" :key="g.gradeId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
              <td class="whitespace-nowrap text-sm font-semibold">{{ subjectName(g) }}</td>
              <td class="whitespace-nowrap text-sm text-ink-muted">{{ g.gradeType ? pick(g.gradeType.typeNameLo, g.gradeType.typeNameEn) : '—' }}</td>
              <td class="whitespace-nowrap text-sm text-ink-muted">{{ g.term ? pick(g.term.termNameLo, g.term.termNameEn) : '—' }}</td>
              <td class="whitespace-nowrap text-sm text-ink-muted">{{ g.class ? pick(g.class.classNameLo, g.class.classNameEn) : '—' }}</td>
              <td class="whitespace-nowrap text-sm tnum text-ink-muted">{{ fmt.date(g.recordedAt) }}</td>
              <td class="whitespace-nowrap text-right">
                <span class="text-base font-bold tnum" :class="scoreTone(g)">{{ score(g) }}</span>
                <span class="text-xs text-ink-subtle tnum">/{{ Number(g.maxScore) || 100 }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Phones/tablets: cards -->
    <ul v-else class="flex flex-col gap-2.5">
      <li v-for="g in filtered" :key="g.gradeId" class="panel p-4 flex items-center gap-3">
        <ValueTile :value="score(g)" :caption="`/${Number(g.maxScore) || 100}`" :tone="scoreTileTone(g)" />
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold text-ink truncate">{{ subjectName(g) }}</p>
          <p class="text-xs text-ink-muted truncate">
            <template v-if="g.gradeType">{{ pick(g.gradeType.typeNameLo, g.gradeType.typeNameEn) }} · </template>
            <template v-if="g.term">{{ pick(g.term.termNameLo, g.term.termNameEn) }} · </template>{{ fmt.date(g.recordedAt) }}
          </p>
          <p v-if="g.remarks" class="text-xs text-ink-muted italic mt-0.5">“{{ g.remarks }}”</p>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useParentStore } from '../../application/stores/parent';
import { useAppMode } from '../../composables/useAppMode';
import ChildSelect from '../../components/ChildSelect.vue';
import type { Grade } from '../../domain/models/Academics';
import type { ValueTileTone } from '../../components/ValueTile.vue';

const { t, locale } = useI18n();
const fmt = useFormat();

definePageMeta({ layout: 'parent' });
useHead({ title: computed(() => `${t('parentPortal.childs_grades')} — ${t('parentPortal.title')}`) });

const parentStore = useParentStore();
const isApp = useAppMode();
const selectedChildId = ref<number | null>(null);
const search = ref('');

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const subjectName = (g: Grade) => pick(g.subject?.subjectNameLo, g.subject?.subjectNameEn) || t('common.unknown');
const score = (g: Grade) => (g.score === null || g.score === '' ? '—' : Number(g.score));
const ratio = (g: Grade) => (g.score === null ? null : Number(g.score) / (Number(g.maxScore) || 100));
const scoreTone = (g: Grade) => {
  const r = ratio(g);
  if (r === null) return 'text-ink-subtle';
  return r >= 0.8 ? 'text-success' : r >= 0.5 ? 'text-ink' : 'text-danger';
};
const scoreTileTone = (g: Grade): ValueTileTone => {
  const r = ratio(g);
  if (r === null) return 'neutral';
  return r >= 0.8 ? 'success' : r >= 0.5 ? 'primary' : 'danger';
};

// Search over subject, grade type and term (all of a child's grades are loaded).
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return parentStore.childGrades;
  return parentStore.childGrades.filter((g) => [
    g.subject?.subjectNameLo, g.subject?.subjectNameEn, g.gradeType?.typeNameLo, g.gradeType?.typeNameEn, g.term?.termNameLo, g.term?.termNameEn,
  ].filter(Boolean).join(' ').toLowerCase().includes(q));
});

const loadGrades = async () => {
  if (selectedChildId.value) await parentStore.fetchChildGrades(selectedChildId.value);
};

onMounted(async () => {
  await parentStore.fetchChildren();
  selectedChildId.value = parentStore.children[0]?.studentId ?? null;
  await loadGrades();
});
</script>
