<template>
  <div class="flex flex-col gap-5">
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('behavior.search_categories_ph')" />
      <AppSelect v-model="typeFilter" class="input-field w-full sm:w-44" :aria-label="$t('behavior.col_type')">
        <option value="">{{ $t('behavior.all_types') }}</option>
        <option value="merit">{{ $t('behavior.type_merit') }}</option>
        <option value="demerit">{{ $t('behavior.type_demerit') }}</option>
      </AppSelect>
      <button type="button" class="btn-primary inline-flex items-center gap-1.5 sm:ml-auto" @click="openCategoryModal()">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('behavior.add_category') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('behavior.name_lo') }}</th>
              <th>{{ $t('behavior.name_en') }}</th>
              <th>{{ $t('behavior.col_type') }}</th>
              <th class="text-right">{{ $t('behavior.default_points') }}</th>
              <th class="text-right">{{ $t('behavior.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loadingCategories && !categories.length">
              <td colspan="6" class="text-center py-10"><LoadingSpinner /></td>
            </tr>
            <EmptyRow v-else-if="!rows.length" :colspan="6" :title="search || typeFilter ? $t('common.no_results') : $t('behavior.no_categories')" />
            <tr v-for="(c, i) in rows" :key="c.categoryId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
              <td class="font-semibold text-sm text-ink">{{ c.nameLo }}</td>
              <td class="text-sm text-ink-muted">{{ c.nameEn }}</td>
              <td class="whitespace-nowrap">
                <StatusBadge :status="c.type" :tone="typeTone(c.type)" :label="c.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit')" />
              </td>
              <td class="text-right whitespace-nowrap">
                <span class="font-bold text-sm tnum" :class="pointsClass(c.type)">{{ signedPoints(c.type, c.defaultPoints) }}</span>
              </td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openCategoryModal(c)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="deleteCategory(c)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AppModal :open="categoryModalOpen" :title="editingCategoryId ? $t('behavior.modal_cat_edit_title') : $t('behavior.modal_cat_title')" size="sm" @update:open="categoryModalOpen = $event">
      <form id="behavior-category-form" class="flex flex-col gap-4" @submit.prevent="submitCategory">
        <FormField v-slot="{ id }" :label="$t('behavior.name_lo')" required>
          <input :id="id" v-model.trim="categoryForm.nameLo" type="text" class="input-field" required>
        </FormField>
        <FormField v-slot="{ id }" :label="$t('behavior.name_en')" required>
          <input :id="id" v-model.trim="categoryForm.nameEn" type="text" class="input-field" required>
        </FormField>
        <div class="grid grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('behavior.col_type')" required>
            <AppSelect :id="id" v-model="categoryForm.type" class="input-field" required>
              <option value="merit">{{ $t('behavior.type_merit') }}</option>
              <option value="demerit">{{ $t('behavior.type_demerit') }}</option>
            </AppSelect>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('behavior.default_points')" required>
            <input :id="id" v-model.number="categoryForm.defaultPoints" type="number" min="1" max="50" class="input-field" required>
          </FormField>
        </div>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="categoryModalOpen = false">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" form="behavior-category-form" class="btn-primary" :disabled="saving">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ saving ? $t('common.loading') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import AppModal from '../../../components/AppModal.vue';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.behaviorCategories') });
const dialog = useDialog();
const toast = useToast();
const apiClient = useApiClient();
const { pick, signedPoints, pointsClass, typeTone, categories, loadingCategories, fetchCategories } = useBehavior();

// The category list is short and comes whole; search and type filter run here.
const search = ref('');
const typeFilter = ref('');
const rows = computed(() => {
  const q = search.value.trim().toLowerCase();
  return categories.value.filter((c) =>
    (!typeFilter.value || c.type === typeFilter.value)
    && (!q || `${c.nameLo} ${c.nameEn}`.toLowerCase().includes(q)));
});

const categoryModalOpen = ref(false);
const saving = ref(false);
const editingCategoryId = ref<number | null>(null);
const categoryForm = reactive({
  nameLo: '',
  nameEn: '',
  type: 'merit' as 'merit' | 'demerit',
  defaultPoints: 5,
});

// The same modal adds a category or, given one, edits it.
function openCategoryModal(cat?: any) {
  editingCategoryId.value = cat?.categoryId ?? null;
  categoryForm.nameLo = cat?.nameLo ?? '';
  categoryForm.nameEn = cat?.nameEn ?? '';
  categoryForm.type = cat?.type ?? 'merit';
  categoryForm.defaultPoints = cat?.defaultPoints ?? 5;
  categoryModalOpen.value = true;
}

async function submitCategory() {
  saving.value = true;
  try {
    if (editingCategoryId.value) {
      await apiClient(`${API_ENDPOINTS.behavior.categories}/${editingCategoryId.value}`, { method: 'PUT', body: categoryForm });
    } else {
      await apiClient(API_ENDPOINTS.behavior.categories, { method: 'POST', body: categoryForm });
    }
    categoryModalOpen.value = false;
    await fetchCategories();
    toast.success(t(editingCategoryId.value ? 'toast.updated' : 'toast.created', { name: t('entity.behavior_category') }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
}

function deleteCategory(cat: any) {
  dialog.confirm({
    message: t('behavior.confirm_delete_category', { name: pick(cat.nameLo, cat.nameEn) }),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.behavior_category') }),
    onConfirm: async () => {
      await apiClient(`${API_ENDPOINTS.behavior.categories}/${cat.categoryId}`, { method: 'DELETE' });
      await fetchCategories();
    },
  });
}

onMounted(fetchCategories);
</script>
