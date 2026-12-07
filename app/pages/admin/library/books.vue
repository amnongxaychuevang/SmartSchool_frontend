<template>
  <div class="flex flex-col gap-5">
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput
        v-model="bookSearch"
        class="w-full sm:w-80"
        :placeholder="$t('library.search_books_ph')"
        @input="onBookSearch"
        @clear="onBookSearch"
      />
      <AppSelect v-model.number="bookCategoryFilter" class="input-field w-full sm:w-52" :aria-label="$t('library.col_category')" @change="bookPage = 1; fetchBooks()">
        <option :value="0">{{ $t('library.all_categories') }}</option>
        <option v-for="c in categories" :key="c.categoryId" :value="c.categoryId">{{ categoryName(c) }}</option>
      </AppSelect>
      <button v-if="canManage" type="button" class="btn-primary ml-auto" @click="openBookModal()">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('library.add_book') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('library.col_title') }}</th>
              <th>{{ $t('library.col_category') }}</th>
              <th>{{ $t('library.col_author') }}</th>
              <th>{{ $t('library.col_isbn') }}</th>
              <th>{{ $t('library.col_shelf') }}</th>
              <th class="text-right">{{ $t('library.col_total') }}</th>
              <th class="text-right">{{ $t('library.col_available') }}</th>
              <th v-if="canManage" class="text-right">{{ $t('library.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!books.length" :colspan="canManage ? 9 : 8" :title="$t('library.empty_books')" />
            <tr v-for="(b, i) in books" :key="b.bookId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (bookPage - 1) * PAGE_SIZE + i + 1 }}</td>
              <td>
                <div class="flex items-center gap-2.5">
                  <BookCover :url="b.coverUrl" />
                  <span class="font-semibold text-sm text-ink">{{ bookTitle(b) }}</span>
                </div>
              </td>
              <td class="text-sm text-ink-muted">{{ b.category ? categoryName(b.category) : '—' }}</td>
              <td class="text-sm text-ink-muted">{{ b.author || '—' }}</td>
              <td class="text-xs tnum text-ink-muted whitespace-nowrap">{{ b.isbn || '—' }}</td>
              <td class="text-xs tnum font-semibold text-primary whitespace-nowrap">{{ b.shelfLocation || '—' }}</td>
              <td class="text-right tnum text-sm">{{ b.totalCopies }}</td>
              <td class="text-right">
                <span :class="b.availableCopies > 0 ? 'badge-success' : 'badge-danger'">{{ b.availableCopies }} {{ $t('library.copies_unit') }}</span>
              </td>
              <td v-if="canManage" class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openBookModal(b)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="deleteBook(b)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :current-page="bookPage" :total-pages="bookPages" :total="bookTotal" :page-size="PAGE_SIZE" @update:page="(p) => { bookPage = p; fetchBooks(); }" />
    </section>

    <!-- Modal: add / edit a book -->
    <AppModal :open="bookModalOpen" :title="editingBookId ? $t('library.modal_edit_book') : $t('library.modal_add_book')" @update:open="bookModalOpen = $event">
      <form id="library-book-form" class="flex flex-col gap-4" @submit.prevent="submitBook">
        <!-- Cover: saved with the book (uploaded right after the book is created/updated) -->
        <div class="flex items-start gap-4">
          <div
            class="relative w-24 h-32 shrink-0 rounded-lg border border-dashed border-line-strong bg-surface-2 overflow-hidden flex items-center justify-center text-ink-subtle"
            @dragover.prevent
            @drop.prevent="onCoverDrop"
          >
            <img v-if="coverPreview" :src="coverPreview" alt="" class="absolute inset-0 w-full h-full max-w-none object-cover">
            <span v-else class="text-[11px] text-center px-2">{{ $t('library.no_cover') }}</span>
          </div>
          <div class="flex flex-col gap-2 min-w-0">
            <span class="text-sm font-semibold">{{ $t('library.cover') }}</span>
            <p class="text-xs text-ink-muted">{{ $t('library.cover_hint') }}</p>
            <div class="flex flex-wrap gap-2">
              <label for="book-cover" class="btn-secondary text-xs cursor-pointer">{{ coverPreview ? $t('library.change_cover') : $t('library.choose_cover') }}</label>
              <input id="book-cover" ref="coverInput" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onCover">
              <button v-if="coverFile" type="button" class="btn-secondary text-xs" @click="clearNewCover">{{ $t('library.keep_old_cover') }}</button>
              <button v-else-if="editingCoverUrl" type="button" class="btn-secondary text-xs text-danger" @click="removeCover">{{ $t('library.remove_cover') }}</button>
            </div>
            <p v-if="coverFile" class="text-[11px] text-ink-subtle truncate">{{ coverFile.name }} · {{ $t('library.cover_saved_on_save') }}</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('library.title_lo')" required>
            <input :id="id" v-model.trim="bookForm.titleLo" type="text" maxlength="200" class="input-field" required>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('library.title_en')" required>
            <input :id="id" v-model.trim="bookForm.titleEn" type="text" maxlength="200" class="input-field" required>
          </FormField>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('library.author_label')" required>
            <input :id="id" v-model.trim="bookForm.author" type="text" maxlength="150" class="input-field" required>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('library.col_category')">
            <AppSelect :id="id" v-model="bookForm.categoryId" class="input-field">
              <option :value="null">{{ $t('library.select_category') }}</option>
              <option v-for="c in categories" :key="c.categoryId" :value="c.categoryId">{{ categoryName(c) }}</option>
            </AppSelect>
          </FormField>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField v-slot="{ id }" :label="$t('library.col_isbn')">
            <input :id="id" v-model.trim="bookForm.isbn" type="text" maxlength="50" class="input-field" :placeholder="$t('library.isbn_ph')">
          </FormField>
          <FormField v-slot="{ id }" :label="$t('library.shelf_label')">
            <input :id="id" v-model.trim="bookForm.shelfLocation" type="text" maxlength="100" class="input-field" :placeholder="$t('library.shelf_ph')">
          </FormField>
          <FormField v-slot="{ id }" :label="$t('library.total_copies_label')" required>
            <input :id="id" v-model.number="bookForm.totalCopies" type="number" min="1" max="1000" class="input-field" required>
          </FormField>
        </div>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="bookModalOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="library-book-form" class="btn-primary" :disabled="savingBook"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ savingBook ? $t('common.saving') : $t('common.save') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
import AppModal from '../../../components/AppModal.vue';
import BookCover from '../../../components/library/BookCover.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.libraryBooks') });
const dialog = useDialog();
const toast = useToast();
const apiClient = useApiClient();
const route = useRoute();
const mediaUrl = useMediaUrl();
const { bookTitle, categoryName, libraryError, orLibraryError } = useLibrary();
const authStore = useAuthStore();
const canManage = computed(() => hasPermission(authStore.permissions, 'library.manage'));

const PAGE_SIZE = LIBRARY_PAGE_SIZE;
const books = ref<any[]>([]);
const categories = ref<any[]>([]);
const bookSearch = ref('');
// ?categoryId= opens the catalogue filtered (the link from the categories page).
const bookCategoryFilter = ref(Number(route.query.categoryId) || 0);
const bookPage = ref(1);
const bookTotal = ref(0);
const bookPages = ref(1);

const fetchCategories = async () => {
  try {
    const res = await apiClient<any>(API_ENDPOINTS.library.categories);
    categories.value = res.data.categories;
  } catch (err) {
    console.error('Error fetching categories:', err);
  }
};

const fetchBooks = async () => {
  try {
    const query: Record<string, string | number> = { page: bookPage.value, limit: PAGE_SIZE };
    if (bookSearch.value.trim()) query.search = bookSearch.value.trim();
    if (bookCategoryFilter.value) query.categoryId = bookCategoryFilter.value;
    const res = await apiClient<any>(API_ENDPOINTS.library.books, { query });
    books.value = res.data.books;
    bookTotal.value = res.data.pagination.total;
    bookPages.value = Math.max(1, res.data.pagination.totalPages);
  } catch (err) {
    console.error('Error fetching books:', err);
  }
};

let searchTimer: ReturnType<typeof setTimeout> | undefined;
function onBookSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { bookPage.value = 1; fetchBooks(); }, 300);
}
onBeforeUnmount(() => clearTimeout(searchTimer));

// ── Add / edit ──
const bookModalOpen = ref(false);
const savingBook = ref(false);
const editingBookId = ref<number | null>(null);
const bookForm = reactive({
  isbn: '',
  titleLo: '',
  titleEn: '',
  author: '',
  categoryId: null as number | null,
  shelfLocation: '',
  totalCopies: 1,
});

// Cover chosen in the modal (uploaded on save) and the book's current one.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const coverFile = ref<File | null>(null);
const coverInput = ref<HTMLInputElement | null>(null);
const editingCoverUrl = ref<string | null>(null);
const coverObjectUrl = ref('');
const coverPreview = computed(() => coverObjectUrl.value || (editingCoverUrl.value ? mediaUrl(editingCoverUrl.value) ?? '' : ''));
function setCoverFile(file: File | null) {
  if (coverObjectUrl.value) URL.revokeObjectURL(coverObjectUrl.value);
  coverFile.value = file;
  coverObjectUrl.value = file ? URL.createObjectURL(file) : '';
}
const onCover = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0] ?? null;
  if (file && IMAGE_TYPES.includes(file.type)) setCoverFile(file);
};
const onCoverDrop = (e: DragEvent) => {
  const file = e.dataTransfer?.files?.[0];
  if (file && IMAGE_TYPES.includes(file.type)) setCoverFile(file);
};
function clearNewCover() {
  setCoverFile(null);
  if (coverInput.value) coverInput.value.value = '';
}
function removeCover() {
  const bookId = editingBookId.value;
  if (!bookId) return;
  dialog.confirm({
    message: t('library.confirm_remove_cover'),
    tone: 'danger',
    confirmLabel: t('library.remove_cover'),
    successMessage: t('toast.deleted', { name: t('entity.book_cover') }),
    onConfirm: () => orLibraryError(async () => {
      await apiClient(`${API_ENDPOINTS.library.books}/${bookId}/cover`, { method: 'DELETE' });
      editingCoverUrl.value = null;
      await fetchBooks();
    }),
  });
}
onBeforeUnmount(() => { if (coverObjectUrl.value) URL.revokeObjectURL(coverObjectUrl.value); });

// The same modal adds a book or, given one, edits it.
const openBookModal = (b?: any) => {
  editingBookId.value = b?.bookId ?? null;
  editingCoverUrl.value = b?.coverUrl ?? null;
  clearNewCover();
  bookForm.isbn = b?.isbn ?? '';
  bookForm.titleLo = b?.titleLo ?? '';
  bookForm.titleEn = b?.titleEn ?? '';
  bookForm.author = b?.author ?? '';
  bookForm.categoryId = b ? (b.categoryId ?? null) : (bookCategoryFilter.value || null);
  bookForm.shelfLocation = b?.shelfLocation ?? '';
  bookForm.totalCopies = b?.totalCopies ?? 1;
  bookModalOpen.value = true;
};

const submitBook = async () => {
  savingBook.value = true;
  try {
    // Empty ISBN / shelf are sent as '' so editing can clear them.
    const body = { ...bookForm };
    let bookId = editingBookId.value;
    if (bookId) {
      await apiClient(`${API_ENDPOINTS.library.books}/${bookId}`, { method: 'PUT', body });
    } else {
      const res = await apiClient<any>(API_ENDPOINTS.library.books, { method: 'POST', body });
      bookId = res.data.book.bookId;
      // A retry after a failed cover upload must edit this book, not create it again.
      editingBookId.value = bookId;
    }
    if (coverFile.value && bookId) {
      const form = new FormData();
      form.append('cover', coverFile.value);
      const res = await apiClient<any>(`${API_ENDPOINTS.library.books}/${bookId}/cover`, { method: 'POST', body: form });
      editingCoverUrl.value = res.data.book.coverUrl;
      clearNewCover();
    }
    bookModalOpen.value = false;
    await fetchBooks();
    toast.success(t(editingBookId.value ? 'toast.updated' : 'toast.created', { name: t('entity.book') }));
  } catch (err) {
    dialog.error(libraryError(err));
  } finally {
    savingBook.value = false;
  }
};

const deleteBook = (b: any) => {
  dialog.confirm({
    message: t('library.confirm_delete_book'),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.book') }),
    onConfirm: () => orLibraryError(async () => {
      await apiClient(`${API_ENDPOINTS.library.books}/${b.bookId}`, { method: 'DELETE' });
      await fetchBooks();
    }),
  });
};

onMounted(() => {
  fetchCategories();
  fetchBooks();
});
</script>
