<template>
  <div class="flex flex-col gap-4">
    <!-- Filters: search first, then which child -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('parent_behavior.search_ph')" :aria-label="$t('parent_behavior.search_ph')" @input="onSearch" @clear="list.reload()" />
      <ChildSelect v-model="selectedChildId" @change="loadChild" />
    </div>

    <p v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ loadError }}</p>
    <LoadingSpinner v-if="loading" />

    <template v-else-if="data">
      <div class="grid grid-cols-3 gap-3 lg:gap-4">
        <section class="panel p-4 lg:p-5">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('parent_behavior.score') }}</p>
          <p class="mt-1 text-2xl lg:text-3xl font-bold tnum">{{ data.summary.finalScore }}<span class="text-sm font-normal text-ink-muted">/100</span></p>
          <span class="mt-1.5 inline-block" :class="ratingBadge">{{ $t(`behavior.rating_${data.summary.rating}`) }}</span>
        </section>
        <section class="panel p-4 lg:p-5">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('behavior.merits') }}</p>
          <p class="mt-1 text-2xl font-bold text-success tnum">+{{ data.summary.totalMerits }}</p>
        </section>
        <section class="panel p-4 lg:p-5">
          <p class="text-xs font-semibold text-ink-muted">{{ $t('behavior.demerits') }}</p>
          <p class="mt-1 text-2xl font-bold text-danger tnum">-{{ data.summary.totalDemerits }}</p>
        </section>
      </div>

      <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-10" />
      <div v-else-if="!list.rows.value.length" class="panel">
        <EmptyState :icon="search ? 'search' : 'none'" :title="search ? $t('common.empty') : $t('behavior.empty_timeline')" />
      </div>

      <!-- Computers: a table -->
      <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table w-full min-w-max">
            <thead>
              <tr>
                <th class="w-10 text-center">#</th>
                <th>{{ $t('behavior.col_date') }}</th>
                <th>{{ $t('behavior.col_type') }}</th>
                <th>{{ $t('behavior.col_title') }}</th>
                <th>{{ $t('parent_behavior.col_category') }}</th>
                <th>{{ $t('behavior.col_action') }}</th>
                <th class="text-right">{{ $t('behavior.col_points') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(rec, i) in list.rows.value" :key="rec.recordId">
                <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
                <td class="whitespace-nowrap text-sm tnum">{{ fmt.date(rec.incidentDate) }}</td>
                <td class="whitespace-nowrap"><span :class="rec.type === 'merit' ? 'badge-success' : 'badge-danger'">{{ rec.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit') }}</span></td>
                <td class="max-w-sm">
                  <p class="text-sm font-semibold whitespace-normal">{{ pick(rec.titleLo, rec.titleEn) }}</p>
                  <p v-if="rec.description" class="text-xs text-ink-muted whitespace-normal line-clamp-2">{{ rec.description }}</p>
                </td>
                <td class="whitespace-nowrap text-sm text-ink-muted">{{ rec.category ? pick(rec.category.nameLo, rec.category.nameEn) : '—' }}</td>
                <td class="max-w-xs text-sm whitespace-normal">{{ rec.actionTaken || '—' }}</td>
                <td class="text-right whitespace-nowrap text-base font-bold tnum" :class="rec.type === 'merit' ? 'text-success' : 'text-danger'">{{ rec.type === 'merit' ? '+' : '-' }}{{ rec.points }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <PagedListFooter :list="list" />
      </section>

      <!-- Phones/tablets: cards -->
      <template v-else>
        <ul class="flex flex-col gap-2.5">
          <li v-for="rec in list.rows.value" :key="rec.recordId" class="panel p-4 flex items-start gap-3">
            <ValueTile :value="`${rec.type === 'merit' ? '+' : '-'}${rec.points}`" :tone="rec.type === 'merit' ? 'success' : 'danger'" />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <p class="text-sm font-semibold text-ink">{{ pick(rec.titleLo, rec.titleEn) }}</p>
                <span class="shrink-0" :class="rec.type === 'merit' ? 'badge-success' : 'badge-danger'">{{ rec.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit') }}</span>
              </div>
              <p class="text-xs text-ink-muted tnum mt-0.5">{{ fmt.date(rec.incidentDate) }}<template v-if="rec.category"> · {{ pick(rec.category.nameLo, rec.category.nameEn) }}</template></p>
              <p v-if="rec.description" class="text-sm text-ink-muted mt-1 break-words">{{ rec.description }}</p>
              <p v-if="rec.actionTaken" class="text-sm mt-1">{{ $t('behavior.action_taken_label') }}: {{ rec.actionTaken }}</p>
            </div>
          </li>
        </ul>
        <PagedListFooter :list="list" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { usePagedList } from '../../composables/usePagedList';
import ChildSelect from '../../components/ChildSelect.vue';
import { useDebounced } from '../../composables/useDebounced';
import LoadingSpinner from '../../components/LoadingSpinner.vue';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository, type ChildBehavior } from '../../infrastructure/api/ParentRepository';

definePageMeta({ layout: 'parent' });

const { t, locale } = useI18n();
const fmt = useFormat();
useHead({ title: () => `${t('parent_behavior.title')} — ${t('parentPortal.title')}` });

const parentStore = useParentStore();
const selectedChildId = ref<number | null>(null);
const loading = ref(true);
const loadError = ref('');
const search = ref('');
const onSearch = useDebounced(() => list.reload());

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const data = ref<ChildBehavior | null>(null);
const ratingBadge = computed(() => ({
  excellent: 'badge-success', good: 'badge-teal', fair: 'badge-warning', needs_improvement: 'badge-danger',
}[data.value?.summary.rating ?? 'good']));

// The records: pages of 20 on the web, 30 at a time as the app scrolls (the score boxes count all of them).
const list = usePagedList<ChildBehavior['records'][number]>((page, limit) => parentRepository.getChildBehaviorRecordPage(selectedChildId.value!, { page, limit, search: search.value.trim() || undefined }));

async function loadChild() {
  if (!selectedChildId.value) return;
  loadError.value = '';
  try {
    [data.value] = await Promise.all([parentRepository.getChildBehavior(selectedChildId.value), list.reload()]);
    if (list.error.value) loadError.value = getErrorMessage(list.error.value);
  } catch (err) {
    loadError.value = getErrorMessage(err);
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
