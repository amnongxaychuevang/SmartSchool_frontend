<template>
  <div class="flex flex-col gap-5">
    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard :title="$t('behavior.total_records')" :value="f.number(overview.totalRecords)" color-class="bg-primary">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('behavior.merits')" :value="f.number(overview.totalMerits)" color-class="bg-success">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('behavior.demerits')" :value="f.number(overview.totalDemerits)" color-class="bg-danger">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('behavior.active_students')" :value="f.number(overview.totalStudents)" color-class="bg-ink-muted">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
        </template>
      </StatCard>
    </div>

    <!-- Filters + log button -->
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput v-model="searchQuery" class="w-full sm:w-80" :placeholder="$t('behavior.search_placeholder')" @input="debouncedFetch" @clear="clearSearch" />
      <AppSelect v-model="typeFilter" class="input-field w-full sm:w-44" :aria-label="$t('behavior.col_type')" @change="fetchRecords(1)">
        <option value="">{{ $t('behavior.all_types') }}</option>
        <option value="merit">{{ $t('behavior.type_merit') }}</option>
        <option value="demerit">{{ $t('behavior.type_demerit') }}</option>
      </AppSelect>
      <button type="button" class="btn-primary inline-flex items-center gap-1.5 sm:ml-auto" @click="openCreateModal">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        <span>{{ $t('behavior.log_incident') }}</span>
      </button>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('behavior.col_date') }}</th>
              <th class="w-10" />
              <th>{{ $t('behavior.col_student') }}</th>
              <th>{{ $t('behavior.col_type') }}</th>
              <th>{{ $t('behavior.col_title') }}</th>
              <th class="text-right">{{ $t('behavior.col_points') }}</th>
              <th>{{ $t('behavior.col_action') }}</th>
              <th>{{ $t('behavior.col_recorded_by') }}</th>
              <th class="text-right">{{ $t('behavior.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loadingRecords && !records.length">
              <td colspan="10" class="text-center py-10"><LoadingSpinner /></td>
            </tr>
            <EmptyRow v-else-if="!records.length" :colspan="10" :title="searchQuery || typeFilter ? $t('common.no_results') : $t('behavior.empty_records')" />
            <tr v-for="(rec, i) in records" :key="rec.recordId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td class="text-sm tnum text-ink whitespace-nowrap">{{ f.date(rec.incidentDate) }}</td>
              <td><PersonAvatar :name="studentName(rec.student)" :photo-url="rec.student?.photoUrl" size="sm" /></td>
              <td class="whitespace-nowrap">
                <NuxtLink :to="`/admin/behavior/scores?studentId=${rec.student.studentId}`" class="font-semibold text-sm text-ink hover:text-primary leading-tight">
                  {{ studentName(rec.student) }}
                </NuxtLink>
                <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ rec.student.studentCode }}</p>
              </td>
              <td class="whitespace-nowrap">
                <StatusBadge :status="rec.type" :tone="typeTone(rec.type)" :label="rec.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit')" />
              </td>
              <td class="max-w-[280px]">
                <p class="font-medium text-sm text-ink truncate">{{ pick(rec.titleLo, rec.titleEn) }}</p>
                <p v-if="rec.description" class="text-xs text-ink-muted truncate">{{ rec.description }}</p>
              </td>
              <td class="text-right whitespace-nowrap">
                <span class="font-bold text-sm tnum" :class="pointsClass(rec.type)">{{ signedPoints(rec.type, rec.points) }}</span>
              </td>
              <td class="text-sm text-ink-muted max-w-[180px] truncate">{{ rec.actionTaken || '—' }}</td>
              <td class="text-sm text-ink-muted whitespace-nowrap">{{ rec.recorder ? studentName(rec.recorder) : '—' }}</td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openEditRecord(rec)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="deleteRecord(rec.recordId)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :loading="loadingRecords"
        :current-page="page"
        :total-pages="totalPages"
        :total="total"
        :page-size="pageSize"
        @update:page="fetchRecords"
        @update:page-size="onPageSizeChange"
      />
    </section>

    <!-- Create / edit a record -->
    <AppModal
      :open="createModalOpen"
      :title="editingRecord ? $t('behavior.modal_edit_title') : $t('behavior.modal_log_title')"
      size="lg"
      @update:open="createModalOpen = $event"
    >
      <form id="incident-form" class="flex flex-col gap-3" @submit.prevent="submitRecord">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField :label="$t('behavior.col_student')" required for="behavior-student">
            <p v-if="editingRecord" class="input-field bg-surface-2 text-ink-muted">{{ studentName(editingRecord.student) }}</p>
            <StudentPicker v-else v-model="form.studentId" input-id="behavior-student" />
          </FormField>
          <FormField :label="$t('behavior.col_date')" required for="behavior-date">
            <input id="behavior-date" v-model="form.incidentDate" type="date" class="input-field" required :max="todayStr">
          </FormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField v-slot="{ id }" :label="$t('behavior.col_type')" required>
            <AppSelect :id="id" v-model="form.type" class="input-field" required @change="form.categoryId = undefined">
              <option value="merit">{{ $t('behavior.type_merit') }}</option>
              <option value="demerit">{{ $t('behavior.type_demerit') }}</option>
            </AppSelect>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('behavior.category')">
            <AppSelect :id="id" v-model="form.categoryId" class="input-field" @change="onCategorySelect">
              <option :value="undefined">—</option>
              <option v-for="c in filteredCategories" :key="c.categoryId" :value="c.categoryId">
                {{ pick(c.nameLo, c.nameEn) }} ({{ c.defaultPoints }} {{ $t('behavior.points_unit') }})
              </option>
            </AppSelect>
          </FormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField v-slot="{ id }" :label="$t('behavior.title_lo')" required>
            <input :id="id" v-model.trim="form.titleLo" type="text" class="input-field" required>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('behavior.title_en')" required>
            <input :id="id" v-model.trim="form.titleEn" type="text" class="input-field" required>
          </FormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField v-slot="{ id }" :label="$t('behavior.col_points')" required>
            <input :id="id" v-model.number="form.points" type="number" min="1" max="50" class="input-field" required>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('behavior.col_action')">
            <input :id="id" v-model.trim="form.actionTaken" type="text" class="input-field">
          </FormField>
        </div>

        <FormField v-slot="{ id }" :label="$t('common.description')">
          <textarea :id="id" v-model.trim="form.description" class="input-field py-1.5" rows="2" />
        </FormField>

        <label v-if="!editingRecord" class="flex items-center gap-2 pt-1 text-sm text-ink cursor-pointer">
          <input v-model="form.notifyParent" type="checkbox" class="rounded accent-primary">
          {{ $t('behavior.notify_parent_checkbox') }}
        </label>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="createModalOpen = false">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" form="incident-form" class="btn-primary" :disabled="savingRecord || !form.studentId">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ savingRecord ? $t('common.loading') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import AppModal from '../../../components/AppModal.vue';
import StudentPicker from '../../../components/StudentPicker.vue';
import PaginationBar from '../../../components/PaginationBar.vue';
import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.behaviorRecords') });
const dialog = useDialog();
const toast = useToast();
const apiClient = useApiClient();
const f = useFormat();
const { pick, studentName, signedPoints, pointsClass, typeTone, categories, fetchCategories } = useBehavior();

const overview = ref({ totalRecords: 0, totalMerits: 0, totalDemerits: 0, totalStudents: 0 });

const records = ref<any[]>([]);
const loadingRecords = ref(false);
const searchQuery = ref('');
const typeFilter = ref('');
const page = ref(1);
const pageSize = ref(15);
const total = ref(0);
const totalPages = ref(1);

async function fetchOverview() {
  try {
    const res = await apiClient<any>(API_ENDPOINTS.behavior.overview, { method: 'GET' });
    if (res?.data) overview.value = res.data;
  } catch (err) {
    console.error('Error fetching behavior overview:', err);
  }
}

async function fetchRecords(p?: number) {
  if (typeof p === 'number') page.value = p;
  loadingRecords.value = true;
  try {
    const query: Record<string, string | number> = { page: page.value, limit: pageSize.value };
    if (searchQuery.value.trim()) query.search = searchQuery.value.trim();
    if (typeFilter.value) query.type = typeFilter.value;
    const res = await apiClient<any>(API_ENDPOINTS.behavior.records, { method: 'GET', query });
    if (res?.data?.records) {
      records.value = res.data.records;
      total.value = res.data.total ?? res.data.pagination?.total ?? 0;
      totalPages.value = Math.max(1, res.data.totalPages ?? res.data.pagination?.totalPages ?? 1);
      page.value = res.data.page ?? res.data.pagination?.page ?? page.value;
    }
  } catch (err) {
    console.error('Error fetching behavior records:', err);
  } finally {
    loadingRecords.value = false;
  }
}

function onPageSizeChange(size: number) {
  pageSize.value = size;
  fetchRecords(1);
}

function clearSearch() {
  searchQuery.value = '';
  fetchRecords(1);
}

let debounceTimer: ReturnType<typeof setTimeout> | undefined;
function debouncedFetch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => fetchRecords(1), 300);
}

// ── Create / edit ──
const createModalOpen = ref(false);
const savingRecord = ref(false);
const editingRecord = ref<any>(null);

// Calendar date on this device, as the date input expects (YYYY-MM-DD).
const localDate = (d: Date) => d.toLocaleDateString('en-CA');
const todayStr = computed(() => localDate(new Date()));

const form = reactive({
  studentId: null as number | null,
  categoryId: undefined as number | undefined,
  type: 'merit' as 'merit' | 'demerit',
  titleLo: '',
  titleEn: '',
  description: '',
  points: 5,
  actionTaken: '',
  notifyParent: true,
  incidentDate: '',
});

const filteredCategories = computed(() => categories.value.filter((c) => c.type === form.type));

function openCreateModal() {
  editingRecord.value = null;
  Object.assign(form, {
    studentId: null, categoryId: undefined, type: 'merit', titleLo: '', titleEn: '',
    description: '', points: 5, actionTaken: '', notifyParent: true, incidentDate: todayStr.value,
  });
  createModalOpen.value = true;
}

function openEditRecord(rec: any) {
  editingRecord.value = rec;
  Object.assign(form, {
    studentId: rec.student.studentId,
    categoryId: rec.categoryId ?? undefined,
    type: rec.type,
    titleLo: rec.titleLo,
    titleEn: rec.titleEn,
    description: rec.description ?? '',
    points: rec.points,
    actionTaken: rec.actionTaken ?? '',
    incidentDate: localDate(new Date(rec.incidentDate)),
  });
  createModalOpen.value = true;
}

// Picking a category fills in its standard title and points.
function onCategorySelect() {
  const cat = categories.value.find((c) => c.categoryId === form.categoryId);
  if (!cat) return;
  form.titleLo = cat.nameLo;
  form.titleEn = cat.nameEn;
  form.points = cat.defaultPoints;
}

async function submitRecord() {
  if (!form.studentId) return;
  savingRecord.value = true;
  try {
    if (editingRecord.value) {
      const { studentId: _s, notifyParent: _n, ...changes } = form;
      await apiClient(`${API_ENDPOINTS.behavior.records}/${editingRecord.value.recordId}`, {
        method: 'PUT',
        body: { ...changes, categoryId: changes.categoryId ?? null },
      });
    } else {
      await apiClient(API_ENDPOINTS.behavior.records, { method: 'POST', body: form });
    }
    createModalOpen.value = false;
    await Promise.all([fetchRecords(), fetchOverview()]);
    toast.success(t(editingRecord.value ? 'toast.updated' : 'toast.created', { name: t('entity.behavior_record') }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    savingRecord.value = false;
  }
}

function deleteRecord(id: number) {
  dialog.confirm({
    message: t('behavior.confirm_delete'),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.behavior_record') }),
    onConfirm: async () => {
      await apiClient(`${API_ENDPOINTS.behavior.records}/${id}`, { method: 'DELETE' });
      await Promise.all([fetchRecords(), fetchOverview()]);
    },
  });
}

onMounted(() => {
  fetchOverview();
  fetchCategories();
  fetchRecords();
});
onUnmounted(() => clearTimeout(debounceTimer));
</script>
