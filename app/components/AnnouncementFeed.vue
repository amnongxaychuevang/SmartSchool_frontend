<template>
  <!-- Announcements as cards, like the calendar's events: a date block on the left, the title
       with who it is for at the right, then the start of the text. Tap or click to read it all. -->
  <div class="flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('announcement_feed.search_ph')" :aria-label="$t('announcement_feed.search_ph')" @input="onSearch" @clear="list.reload()" />
    </div>

    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-12" />

    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'megaphone'" :title="search ? $t('common.empty') : $t('announcement_feed.empty')" />
    </div>

    <template v-else>
      <ul class="grid gap-2.5 lg:gap-3 xl:grid-cols-2">
        <li v-for="a in list.rows.value" :key="a.announcementId">
          <button
            type="button"
            class="w-full h-full text-left panel p-3 lg:p-4 flex items-start gap-3 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]"
            @click="open = a"
          >
            <!-- Date block -->
            <span
              class="w-14 shrink-0 rounded-lg py-1.5 flex flex-col items-center leading-none"
              :class="isNew(a) ? 'bg-primary text-white' : 'bg-primary-soft text-primary-ink'"
            >
              <span class="text-xl font-bold tnum">{{ parts(a)?.day }}</span>
              <span class="text-[11px] font-semibold mt-1">{{ parts(a)?.month }}</span>
              <span v-if="parts(a)?.year !== thisYear" class="text-[10px] tnum mt-0.5 opacity-80">{{ parts(a)?.year }}</span>
            </span>

            <span class="min-w-0 flex-1">
              <span class="flex items-start justify-between gap-2">
                <span class="min-w-0 font-semibold text-[15px] text-ink leading-snug">{{ pick(a.titleLo, a.titleEn) }}</span>
                <span class="shrink-0 flex flex-col items-end gap-1">
                  <span v-if="isNew(a)" class="rounded-full bg-success-soft text-success px-2 py-0.5 text-[11px] font-semibold">{{ $t('announcement_feed.new') }}</span>
                  <span v-else :class="audienceClass(a)" class="rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap">{{ audienceLabel(a) }}</span>
                </span>
              </span>
              <span class="block mt-1 text-sm text-ink-muted line-clamp-2 lg:line-clamp-3 whitespace-pre-line">{{ pick(a.contentLo, a.contentEn) }}</span>
              <span v-if="showAuthor && a.author" class="mt-2 flex items-center gap-1.5 text-xs text-ink-subtle">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.1a7.5 7.5 0 0 1 15 0A17.9 17.9 0 0 1 12 21.75c-2.68 0-5.22-.59-7.5-1.65Z" /></svg>
                {{ pick(a.author.fullNameLo, a.author.fullNameEn) }}
              </span>
            </span>
          </button>
        </li>
      </ul>
      <PagedListFooter :list="list" :bordered="false" />
    </template>

    <AppModal :open="!!open" :title="open ? pick(open.titleLo, open.titleEn) : ''" :subtitle="open ? fmt.dateLong(open.publishDate) : ''" @update:open="open = null">
      <template v-if="open">
        <span :class="audienceClass(open)" class="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold mb-3">{{ audienceLabel(open) }}</span>
        <p class="text-sm text-ink whitespace-pre-line leading-relaxed">{{ pick(open.contentLo, open.contentEn) }}</p>
        <p v-if="open.author" class="mt-4 pt-3 border-t border-line text-xs text-ink-subtle">{{ $t('announcement_feed.by', { name: pick(open.author.fullNameLo, open.author.fullNameEn) }) }}</p>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePagedList } from '../composables/usePagedList';
import { useDebounced } from '../composables/useDebounced';
import { schoolToday } from '../utils/schoolDate';
import type { Announcement } from '../domain/models/School';
import AppModal from './AppModal.vue';

const props = defineProps<{
  /** One page of announcements for this viewer. */
  load: (params: { page: number; limit: number; search?: string }) => Promise<{ items: Announcement[]; total: number }>;
  /** Show who posted each one (staff see the author; parents see the school). */
  showAuthor?: boolean;
}>();

const { t, locale } = useI18n();
const fmt = useFormat();

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';

const search = ref('');
// Pages of 20 on the web, 30 at a time as the app scrolls.
const list = usePagedList<Announcement>((page, limit) => props.load({ page, limit, search: search.value.trim() || undefined }));
const onSearch = useDebounced(() => list.reload());

/** The announcement being read in full. */
const open = ref<Announcement | null>(null);

const parts = (a: Announcement) => fmt.dateParts(a.publishDate);
const today = schoolToday();
const thisYear = today.slice(0, 4);
// Posted within the last three days (on the school's clock).
const NEW_DAYS = 3;
const isNew = (a: Announcement) => {
  const posted = schoolToday(new Date(a.publishDate));
  const days = (Date.parse(today) - Date.parse(posted)) / 86_400_000;
  return days >= 0 && days < NEW_DAYS;
};

const audienceLabel = (a: Announcement) => {
  if (a.targetAudience === 'class') return a.class ? pick(a.class.classNameLo, a.class.classNameEn) : t('announcement_feed.aud_class');
  return t(`announcement_feed.aud_${a.targetAudience}`);
};
const audienceClass = (a: Announcement) => ({
  all: 'bg-surface-2 text-ink-muted',
  teachers: 'bg-mark-info/15 text-mark-info',
  parents: 'bg-warning-soft text-warning',
  class: 'bg-primary-soft text-primary-ink',
}[a.targetAudience] ?? 'bg-surface-2 text-ink-muted');

onMounted(() => list.reload());
</script>
