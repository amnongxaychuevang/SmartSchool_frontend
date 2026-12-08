<template>
  <nav
    v-if="(totalPages > 1 || (total !== undefined && total > 0)) && !loading"
    class="px-3 sm:px-5 py-3.5 flex flex-row items-center gap-2 sm:gap-3"
    :class="total !== undefined ? 'justify-between' : 'justify-center'"
    :aria-label="$t('common.pagination')"
  >
    <!-- Left: Showing X-Y of Z & Per page selector. One row on a phone too: short range, no labels. -->
    <div v-if="total !== undefined" class="text-xs text-ink-muted flex sm:flex-wrap items-center gap-2 shrink-0">
      <span class="hidden sm:inline">
        {{ $t('common.showing_range', { start, end, total }) }}
      </span>
      <span class="sm:hidden tnum whitespace-nowrap">{{ start }}–{{ end }} / {{ total }}</span>
      <template v-if="pageSize !== undefined && showPageSize">
        <span class="text-line hidden sm:inline">|</span>
        <div class="flex items-center gap-1.5 whitespace-nowrap">
          <span class="hidden sm:inline whitespace-nowrap shrink-0">{{ $t('common.per_page') }}:</span>
          <AppSelect
            :model-value="pageSize"
            class="h-8 w-auto min-w-16 sm:min-w-[4.5rem]"
            @update:model-value="(val) => changePageSize(Number(val))"
          >
            <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
          </AppSelect>
        </div>
      </template>
    </div>

    <!-- Right: Page buttons -->
    <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
      <button
        type="button"
        class="w-7 sm:w-8 h-8 hidden sm:flex items-center justify-center rounded transition-all"
        :class="currentPage <= 1
          ? 'bg-primary/20 text-primary-300 dark:bg-slate-800 dark:text-slate-600 shadow-none cursor-not-allowed'
          : 'bg-primary !text-white hover:bg-primary-hover cursor-pointer'"
        :style="currentPage > 1 ? 'color: #ffffff !important; background-color: rgb(var(--primary)) !important;' : ''"
        :disabled="currentPage <= 1"
        :aria-label="$t('common.first_page')"
        @click="changePage(1)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" :style="currentPage > 1 ? 'stroke: #ffffff !important;' : ''"><path stroke-linecap="round" stroke-linejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" /></svg>
      </button>
      <button
        type="button"
        class="w-7 sm:w-8 h-8 flex items-center justify-center rounded transition-all"
        :class="currentPage <= 1
          ? 'bg-primary/20 text-primary-300 dark:bg-slate-800 dark:text-slate-600 shadow-none cursor-not-allowed'
          : 'bg-primary !text-white hover:bg-primary-hover cursor-pointer'"
        :style="currentPage > 1 ? 'color: #ffffff !important; background-color: rgb(var(--primary)) !important;' : ''"
        :disabled="currentPage <= 1"
        :aria-label="$t('common.prev')"
        @click="changePage(currentPage - 1)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" :style="currentPage > 1 ? 'stroke: #ffffff !important;' : ''"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" /></svg>
      </button>

      <button
        v-for="page in visiblePages"
        :key="page"
        type="button"
        class="min-w-7 sm:min-w-8 h-8 px-1.5 sm:px-2 flex items-center justify-center rounded text-sm tnum transition-colors"
        :class="[page === currentPage
          ? 'bg-primary !text-white font-bold'
          : 'text-slate-600 dark:text-slate-300 hover:bg-surface-2 hover:text-ink font-medium', onPhone(page) ? '' : 'hidden sm:flex']"
        :style="page === currentPage ? 'color: #ffffff !important; background-color: rgb(var(--primary)) !important;' : ''"
        :aria-current="page === currentPage ? 'page' : undefined"
        @click="changePage(page)"
      >
        <span :style="page === currentPage ? 'color: #ffffff !important;' : ''">{{ page }}</span>
      </button>

      <button
        type="button"
        class="w-7 sm:w-8 h-8 flex items-center justify-center rounded transition-all"
        :class="currentPage >= totalPages
          ? 'bg-primary/20 text-primary-300 dark:bg-slate-800 dark:text-slate-600 shadow-none cursor-not-allowed'
          : 'bg-primary !text-white hover:bg-primary-hover cursor-pointer'"
        :style="currentPage < totalPages ? 'color: #ffffff !important; background-color: rgb(var(--primary)) !important;' : ''"
        :disabled="currentPage >= totalPages"
        :aria-label="$t('common.next')"
        @click="changePage(currentPage + 1)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" :style="currentPage < totalPages ? 'stroke: #ffffff !important;' : ''"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
      </button>
      <button
        type="button"
        class="w-7 sm:w-8 h-8 hidden sm:flex items-center justify-center rounded transition-all"
        :class="currentPage >= totalPages
          ? 'bg-primary/20 text-primary-300 dark:bg-slate-800 dark:text-slate-600 shadow-none cursor-not-allowed'
          : 'bg-primary !text-white hover:bg-primary-hover cursor-pointer'"
        :style="currentPage < totalPages ? 'color: #ffffff !important; background-color: rgb(var(--primary)) !important;' : ''"
        :disabled="currentPage >= totalPages"
        :aria-label="$t('common.last_page')"
        @click="changePage(totalPages)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" :style="currentPage < totalPages ? 'stroke: #ffffff !important;' : ''"><path stroke-linecap="round" stroke-linejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{
  currentPage: number;
  totalPages: number;
  total?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  loading?: boolean;
  /** false hides the per-page selector (the page size is chosen by the page, e.g. to fit the screen). */
  showPageSize?: boolean;
}>(), {
  showPageSize: true,
  total: undefined,
  pageSize: undefined,
  pageSizeOptions: () => [15, 20, 25, 50, 100],
  loading: false,
});

const emit = defineEmits<{
  'update:page': [page: number];
  'update:pageSize': [size: number];
}>();

const MAX_VISIBLE = 5;

const start = computed(() => {
  if (!props.total || props.total === 0) return 0;
  const size = props.pageSize || 15;
  return (props.currentPage - 1) * size + 1;
});

const end = computed(() => {
  if (!props.total) return 0;
  const size = props.pageSize || 15;
  return Math.min(props.currentPage * size, props.total);
});

const visiblePages = computed(() => {
  const count = Math.min(MAX_VISIBLE, props.totalPages);
  const startPage = Math.max(1, Math.min(props.currentPage - Math.floor(count / 2), props.totalPages - count + 1));
  return Array.from({ length: count }, (_, i) => startPage + i);
});

/** On a phone only 3 page numbers fit on the row: the current one and its neighbours. */
const onPhone = (page: number) => {
  const shown = visiblePages.value;
  const i = shown.indexOf(props.currentPage);
  const from = Math.max(0, Math.min(i - 1, shown.length - 3));
  return shown.slice(from, from + 3).includes(page);
};

const changePage = (page: number) => {
  if (page >= 1 && page <= props.totalPages && page !== props.currentPage) {
    emit('update:page', page);
  }
};

const changePageSize = (size: number) => {
  if (size !== props.pageSize) {
    emit('update:pageSize', size);
    emit('update:page', 1);
  }
};
</script>

<style scoped lang="postcss">
.pg-arrow {
  @apply w-8 h-8 flex items-center justify-center rounded bg-primary !text-white transition-all hover:bg-primary-hover disabled:bg-primary/20 disabled:!text-primary-300 dark:disabled:bg-slate-800 dark:disabled:!text-slate-600 disabled:shadow-none disabled:cursor-not-allowed;
  color: #ffffff;
}
.pg-arrow:not(:disabled) svg {
  stroke: #ffffff;
}
.pg-num {
  @apply min-w-8 h-8 px-2 flex items-center justify-center rounded text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-surface-2 hover:text-ink font-medium;
}
.pg-num-active {
  @apply bg-primary !text-white font-bold hover:bg-primary dark:!text-white dark:hover:bg-primary;
  color: #ffffff !important;
}
</style>
