<template>
  <div class="relative">
    <input
      :id="inputId"
      v-model="query"
      type="text"
      autocomplete="off"
      class="input-field pr-9"
      :placeholder="$t('library.book_search_ph')"
      :aria-expanded="open"
      @focus="onFocus"
      @input="onInput"
      @keydown.esc="open = false"
      @blur="open = false"
    >
    <InputClearButton v-if="query" @clear="query = ''; onInput()" />
    <ul
      v-if="open && (results.length || searched)"
      class="panel-float absolute z-20 mt-1 w-full max-h-64 overflow-y-auto py-1"
      role="listbox"
    >
      <li v-for="b in results" :key="b.bookId">
        <button
          type="button"
          role="option"
          :aria-selected="b.bookId === modelValue"
          :disabled="b.availableCopies <= 0"
          class="w-full text-left px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between gap-3"
          @mousedown.prevent="choose(b)"
        >
          <img v-if="b.coverUrl" :src="mediaUrl(b.coverUrl) ?? ''" alt="" loading="lazy" class="w-7 h-9 max-w-none shrink-0 rounded object-cover border border-line">
          <span v-else class="w-7 h-9 shrink-0 rounded border border-line bg-surface-2" aria-hidden="true" />
          <span class="min-w-0 flex-1">
            <span class="block font-semibold truncate">{{ title(b) }}</span>
            <span v-if="b.isbn" class="block text-xs text-ink-subtle tnum truncate">{{ b.isbn }}</span>
          </span>
          <span class="shrink-0 text-xs font-semibold tnum" :class="b.availableCopies > 0 ? 'text-success' : 'text-danger'">
            {{ $t('library.remaining_copies', { count: b.availableCopies }) }}
          </span>
        </button>
      </li>
      <li v-if="searched && !results.length" class="px-3 py-2 text-sm text-ink-subtle">{{ $t('library.empty_books') }}</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { useApiClient } from '../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../infrastructure/api/endpoints';

interface BookOption { bookId: number; titleLo: string; titleEn: string | null; author: string | null; isbn: string | null; availableCopies: number; coverUrl?: string | null }

// Type-ahead book search against the API (title, author, ISBN or shelf), so a library of
// any size can be lent from — a plain dropdown only ever held the first page of books.
const props = defineProps<{ modelValue: number | null | undefined; inputId?: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', id: number | undefined): void }>();

const { locale } = useI18n();
const mediaUrl = useMediaUrl();
const apiClient = useApiClient();
const title = (b: BookOption) => (locale.value === 'lo' ? b.titleLo : b.titleEn || b.titleLo);

const query = ref('');
const results = ref<BookOption[]>([]);
const searched = ref(false);
const open = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function search(q: string) {
  const res = await apiClient<{ data: { books: BookOption[] } }>(API_ENDPOINTS.library.books, { query: { ...(q ? { search: q } : {}), limit: 15 } });
  results.value = res.data.books;
  searched.value = true;
}

function onFocus() {
  open.value = true;
  // Show some books straight away, so the field is usable without typing.
  if (!searched.value) search(query.value.trim()).catch(() => {});
}

function onInput() {
  if (props.modelValue) emit('update:modelValue', undefined);
  open.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => search(query.value.trim()).catch(() => {}), 250);
}

function choose(b: BookOption) {
  if (b.availableCopies <= 0) return;
  query.value = title(b);
  emit('update:modelValue', b.bookId);
  open.value = false;
}

onBeforeUnmount(() => clearTimeout(timer));
</script>
