<template>
  <!-- App (phone/tablet): an invisible marker after the list; reaching it loads the next batch. -->
  <div v-if="list.isApp.value" :ref="list.setSentinel" class="flex justify-center" :class="busy ? 'py-4' : 'h-px'">
    <LoadingSpinner v-if="busy" size="sm" padding="py-0" />
  </div>
  <!-- Web: page buttons. -->
  <PaginationBar
    v-else-if="list.total.value > 0"
    :class="bordered ? 'border-t border-line' : ''"
    :loading="list.loading.value"
    :current-page="list.page.value"
    :total-pages="list.totalPages.value"
    :total="list.total.value"
    :page-size="list.pageSize.value"
    @update:page="(p: number) => list.load(p)"
    @update:page-size="(size: number) => list.setPageSize(size)"
  />
</template>

<script setup lang="ts">
// The footer for a usePagedList list: PaginationBar on the web, load-more on scroll in the app.
import { computed } from 'vue';
import type { PagedList } from '../composables/usePagedList';

const props = withDefaults(defineProps<{ list: PagedList; bordered?: boolean }>(), { bordered: true });
const busy = computed(() => props.list.loading.value && props.list.rows.value.length > 0);
</script>
