<template>
  <div class="flex flex-col gap-5">
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput
        v-model="catSearch"
        class="w-full sm:w-80"
        :placeholder="$t('library.search_categories_ph')"
        @input="onCatSearch"
        @clear="onCatSearch"
      />
      <button v-if="canManage" type="button" class="btn-primary ml-auto" @click="openCategoryModal()">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('library.add_category') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('library.category_name_lo') }}</th>
              <th>{{ $t('library.category_name_en') }}</th>
              <th class="text-right">{{ $t('library.col_book_count') }}</th>
              <th v-if="canManage" class="text-right">{{ $t('library.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!catRows.length" :colspan="canManage ? 5 : 4" :title="catSearch ? $t('common.no_results') : $t('library.no_categories')" />
            <tr v-for="(c, i) in catRows" :key="c.categoryId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (catPage - 1) * PAGE_SIZE + i + 1 }}</td>
              <td class="font-semibold text-sm text-ink">{{ c.nameLo }}</td>
              <td class="text-sm text-ink-muted">{{ c.nameEn }}</td>
              <td class="text-right">
                <!-- Opens the catalogue filtered to this category -->
                <NuxtLink :to="{ path: '/admin/library/books', query: { categoryId: c.categoryId } }" class="text-sm font-semibold tnum text-primary hover:underline">
                  {{ $t('library.category_books', { titles: (c._count && c._count.books) || 0, count: c.totalCopies || 0 }) }}
                </NuxtLink>
              </td>
              <td v-if="canManage" class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openCategoryModal(c)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="deleteCategory(c)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :current-page="catPage" :total-pages="catPages" :total="catTotal" :page-size="PAGE_SIZE" @update:page="(p) => { catPage = p; fetchCategoryPage(); }" />
    </section>

    <!-- Modal: add / edit a category -->
    <AppModal :open="categoryModalOpen" :title="editingCategoryId ? $t('library.edit_category') : $t('library.add_category')" size="sm" @update:open="categoryModalOpen = $event">
      <form id="library-category-form" class="flex flex-col gap-4" @submit.prevent="submitCategory">
        <FormField v-slot="{ id }" :label="$t('library.category_name_lo')" required>
          <input :id="id" v-model.trim="categoryForm.nameLo" type="text" maxlength="100" class="input-field" required>
        </FormField>
        <FormField v-slot="{ id }" :label="$t('library.category_name_en')" required>
          <input :id="id" v-model.trim="categoryForm.nameEn" type="text" maxlength="100" class="input-field" required>
        </FormField>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="categoryModalOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="library-category-form" class="btn-primary" :disabled="savingCategory"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ savingCategory ? $t('common.saving') : $t('common.save') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
import AppModal from '../../../components/AppModal.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.libraryCategories') });
const dialog = useDialog();
const toast = useToast();
const apiClient = useApiClient();
const { categoryName, libraryError, orLibraryError } = useLibrary();
const authStore = useAuthStore();
const canManage = computed(() => hasPermission(authStore.permissions, 'library.manage'));

const PAGE_SIZE = LIBRARY_PAGE_SIZE;
const catRows = ref<any[]>([]);
const catSearch = ref('');
const catPage = ref(1);
const catTotal = ref(0);
const catPages = ref(1);

const fetchCategoryPage = async () => {
  try {
    const query: Record<string, string | number> = { page: catPage.value, limit: PAGE_SIZE };
    if (catSearch.value.trim()) query.search = catSearch.value.trim();
    const res = await apiClient<any>(API_ENDPOINTS.library.categories, { query });
    catRows.value = res.data.categories;
    catTotal.value = res.data.pagination.total;
    catPages.value = Math.max(1, res.data.pagination.totalPages);
  } catch (err) {
    console.error('Error fetching categories:', err);
  }
};

let searchTimer: ReturnType<typeof setTimeout> | undefined;
function onCatSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { catPage.value = 1; fetchCategoryPage(); }, 300);
}
onBeforeUnmount(() => clearTimeout(searchTimer));

// ── Add / edit / delete ──
const categoryModalOpen = ref(false);
const savingCategory = ref(false);
const editingCategoryId = ref<number | null>(null);
const categoryForm = reactive({ nameLo: '', nameEn: '' });

const openCategoryModal = (c?: any) => {
  editingCategoryId.value = c?.categoryId ?? null;
  categoryForm.nameLo = c?.nameLo ?? '';
  categoryForm.nameEn = c?.nameEn ?? '';
  categoryModalOpen.value = true;
};

const submitCategory = async () => {
  savingCategory.value = true;
  try {
    if (editingCategoryId.value) {
      await apiClient(`${API_ENDPOINTS.library.categories}/${editingCategoryId.value}`, { method: 'PUT', body: { ...categoryForm } });
    } else {
      await apiClient(API_ENDPOINTS.library.categories, { method: 'POST', body: { ...categoryForm } });
    }
    categoryModalOpen.value = false;
    await fetchCategoryPage();
    toast.success(t(editingCategoryId.value ? 'toast.updated' : 'toast.created', { name: t('entity.library_category') }));
  } catch (err) {
    dialog.error(libraryError(err));
  } finally {
    savingCategory.value = false;
  }
};

const deleteCategory = (c: any) => {
  dialog.confirm({
    message: t('library.confirm_delete_category', { name: categoryName(c) }),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.library_category') }),
    onConfirm: () => orLibraryError(async () => {
      await apiClient(`${API_ENDPOINTS.library.categories}/${c.categoryId}`, { method: 'DELETE' });
      await fetchCategoryPage();
    }),
  });
};

onMounted(fetchCategoryPage);
</script>
