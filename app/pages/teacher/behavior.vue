<template>
  <div class="flex flex-col gap-4">
    <!-- Filters -->
    <div class="flex flex-wrap items-center gap-2">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('behavior.search_placeholder')" :aria-label="$t('behavior.search_placeholder')" @input="onSearch" @clear="list.reload()" />
      <!-- Class and type side by side, also on phones -->
      <div class="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex">
        <AppSelect v-model="classFilter" class="input-field w-full sm:w-48" :aria-label="$t('common.class')" @change="list.reload()">
          <option :value="null">{{ $t('assignments.all_classes') }}</option>
          <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
        </AppSelect>
        <AppSelect v-model="typeFilter" class="input-field w-full sm:w-48" :aria-label="$t('behavior.col_type')" @change="list.reload()">
          <option value="">{{ $t('behavior.all_types') }}</option>
          <option value="merit">{{ $t('behavior.type_merit') }}</option>
          <option value="demerit">{{ $t('behavior.type_demerit') }}</option>
        </AppSelect>
      </div>
      <AppBarAction class="lg:ml-auto" :label="$t('behavior.log_incident')" @click="openForm()" />
    </div>

    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-12" />

    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'inbox'" :title="search ? $t('common.empty') : $t('behavior.empty_records')" />
    </div>

    <!-- Phones/tablets: one card per record, as on the parent's behaviour page; more load on scroll -->
    <template v-else-if="list.isApp.value">
      <ul class="flex flex-col gap-2.5">
        <li v-for="rec in list.rows.value" :key="rec.recordId" class="panel p-4 flex flex-col gap-3">
          <div class="flex items-start gap-3">
            <ValueTile :value="`${rec.type === 'merit' ? '+' : '-'}${rec.points}`" :tone="rec.type === 'merit' ? 'success' : 'danger'" />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-primary truncate">{{ pick(rec.student.fullNameLo, rec.student.fullNameEn) }}</p>
                  <p class="text-sm font-semibold text-ink">{{ pick(rec.titleLo, rec.titleEn) }}</p>
                </div>
                <span class="shrink-0" :class="rec.type === 'merit' ? 'badge-success' : 'badge-danger'">{{ rec.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit') }}</span>
              </div>
              <p class="text-xs text-ink-muted tnum mt-0.5">{{ f.date(rec.incidentDate) }}<template v-if="rec.recorder"> · {{ pick(rec.recorder.fullNameLo, rec.recorder.fullNameEn) }}</template></p>
              <p v-if="rec.actionTaken" class="text-sm mt-1 break-words">{{ $t('behavior.action_taken_label') }}: {{ rec.actionTaken }}</p>
            </div>
          </div>
          <div v-if="rec.recorder?.userId === myUserId" class="grid grid-cols-2 gap-2 border-t border-line pt-3">
            <button type="button" class="btn-secondary h-10" @click="openForm(rec)">{{ $t('common.edit') }}</button>
            <button type="button" class="btn-danger h-10" @click="remove(rec)">{{ $t('common.delete') }}</button>
          </div>
        </li>
      </ul>
      <PagedListFooter :list="list" />
    </template>

    <!-- Computers: a compact table, 20 a page -->
    <section v-else class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('behavior.col_date') }}</th>
              <th>{{ $t('behavior.col_student') }}</th>
              <th>{{ $t('behavior.col_type') }}</th>
              <th>{{ $t('behavior.col_title') }}</th>
              <th class="text-right">{{ $t('behavior.col_points') }}</th>
              <th>{{ $t('behavior.col_recorded_by') }}</th>
              <th class="text-right">{{ $t('behavior.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(rec, i) in list.rows.value" :key="rec.recordId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
              <td class="text-sm tnum whitespace-nowrap text-ink-muted">{{ f.date(rec.incidentDate) }}</td>
              <td>
                <div class="flex items-center gap-3">
                  <PersonAvatar :name="pick(rec.student.fullNameLo, rec.student.fullNameEn)" :photo-url="rec.student.photoUrl" size="sm" />
                  <span class="text-sm font-medium text-ink">{{ pick(rec.student.fullNameLo, rec.student.fullNameEn) }}</span>
                </div>
              </td>
              <td><span :class="rec.type === 'merit' ? 'badge-success' : 'badge-danger'">{{ rec.type === 'merit' ? $t('behavior.type_merit') : $t('behavior.type_demerit') }}</span></td>
              <td class="max-w-xs whitespace-normal">
                <p class="text-sm font-medium text-ink">{{ pick(rec.titleLo, rec.titleEn) }}</p>
                <p v-if="rec.actionTaken" class="text-xs text-ink-muted">{{ $t('behavior.action_taken_label') }}: {{ rec.actionTaken }}</p>
              </td>
              <td class="text-right font-bold tnum" :class="rec.type === 'merit' ? 'text-success' : 'text-danger'">{{ rec.type === 'merit' ? '+' : '-' }}{{ rec.points }}</td>
              <td class="text-sm text-ink-muted">{{ rec.recorder ? pick(rec.recorder.fullNameLo, rec.recorder.fullNameEn) : '—' }}</td>
              <td class="text-right whitespace-nowrap">
                <template v-if="rec.recorder?.userId === myUserId">
                  <button type="button" class="btn-secondary !min-h-8 !px-3 text-xs mr-2" @click="openForm(rec)">{{ $t('common.edit') }}</button>
                  <button type="button" class="btn-danger !min-h-8 !px-3 text-xs" @click="remove(rec)">{{ $t('common.delete') }}</button>
                </template>
                <span v-else class="text-xs text-ink-subtle">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PagedListFooter :list="list" />
    </section>

    <!-- Log / edit -->
    <AppModal :open="formOpen" :title="editing ? $t('behavior.modal_edit_title') : $t('behavior.modal_log_title')" @update:open="formOpen = $event">
      <form class="flex flex-col gap-4" @submit.prevent="save">
        <div v-if="editing">
          <label class="block mb-1.5 text-sm font-semibold">{{ $t('behavior.col_student') }}</label>
          <p class="input-field bg-surface-2 text-ink-muted">{{ pick(editing.student.fullNameLo, editing.student.fullNameEn) }}</p>
        </div>
        <div v-else class="grid grid-cols-2 gap-3 sm:gap-4">
          <FormField :label="$t('common.class')" required for="tb-class">
            <AppSelect id="tb-class" v-model="formClassId" class="input-field" required @change="loadStudents">
              <option :value="null" disabled>{{ $t('assignments.select_class') }}</option>
              <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ pick(c.classNameLo, c.classNameEn) }}</option>
            </AppSelect>
          </FormField>
          <FormField :label="$t('behavior.col_student')" required for="tb-student">
            <AppSelect id="tb-student" v-model="form.studentId" class="input-field" required :disabled="!formClassId">
              <option :value="null" disabled>{{ $t('teacher_behavior.select_student') }}</option>
              <option v-for="s in classStudents" :key="s.studentId" :value="s.studentId">{{ pick(s.fullNameLo, s.fullNameEn) }}</option>
            </AppSelect>
          </FormField>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <FormField :label="$t('behavior.col_type')" required for="tb-type">
            <AppSelect id="tb-type" v-model="form.type" class="input-field" required @change="form.categoryId = null">
              <option value="merit">{{ $t('behavior.type_merit') }}</option>
              <option value="demerit">{{ $t('behavior.type_demerit') }}</option>
            </AppSelect>
          </FormField>
          <FormField class="sm:col-span-2" :label="$t('behavior.tab_categories')" for="tb-cat">
            <AppSelect id="tb-cat" v-model="form.categoryId" class="input-field" @change="applyCategory">
              <option :value="null">—</option>
              <option v-for="c in typeCategories" :key="c.categoryId" :value="c.categoryId">{{ pick(c.nameLo, c.nameEn) }} ({{ c.defaultPoints }} {{ $t('behavior.points_unit') }})</option>
            </AppSelect>
          </FormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField :label="$t('behavior.title_lo')" required for="tb-title-lo">
            <input id="tb-title-lo" v-model.trim="form.titleLo" type="text" class="input-field" required maxlength="150">
          </FormField>
          <FormField :label="$t('behavior.title_en')" required for="tb-title-en">
            <input id="tb-title-en" v-model.trim="form.titleEn" type="text" class="input-field" required maxlength="150">
          </FormField>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <FormField :label="$t('behavior.col_points')" required for="tb-points">
            <NumberInput id="tb-points" v-model="form.points" min="1" max="50" class="input-field" required />
          </FormField>
          <FormField :label="$t('behavior.col_date')" required for="tb-date">
            <DateInput id="tb-date" v-model="form.incidentDate" required :max="todayStr" />
          </FormField>
          <FormField class="col-span-2 sm:col-span-1" :label="$t('behavior.col_action')" for="tb-action">
            <input id="tb-action" v-model.trim="form.actionTaken" type="text" class="input-field" maxlength="255">
          </FormField>
        </div>

        <div>
          <label for="tb-desc" class="block mb-1.5 text-sm font-semibold">{{ $t('common.description') }}</label>
          <textarea id="tb-desc" v-model.trim="form.description" class="input-field" rows="2" />
        </div>

        <label v-if="!editing" class="flex items-center gap-2 text-sm">
          <input v-model="form.notifyParent" type="checkbox" class="h-4 w-4 accent-primary">
          {{ $t('behavior.notify_parent_checkbox') }}
        </label>

        <div class="flex justify-end gap-3 pt-2">
          <button type="button" class="btn-secondary" @click="formOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
          <button type="submit" class="btn-primary" :disabled="saving"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ saving ? $t('common.loading') : $t('common.save') }}</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useApiClient } from '../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../infrastructure/api/types';
import { useAuthStore } from '../../application/stores/auth';
import { usePagedList } from '../../composables/usePagedList';
import { useDebounced } from '../../composables/useDebounced';

interface Named { fullNameEn: string; fullNameLo: string }
interface ClassOption { classId: number; classNameEn: string; classNameLo: string }
interface Category { categoryId: number; nameEn: string; nameLo: string; type: 'merit' | 'demerit'; defaultPoints: number }
interface BehaviorRow {
  recordId: number; type: 'merit' | 'demerit'; titleEn: string; titleLo: string; description: string | null;
  points: number; incidentDate: string; actionTaken: string | null; categoryId: number | null;
  student: Named & { studentId: number; photoUrl: string | null };
  recorder: (Named & { userId: number }) | null;
}

definePageMeta({ layout: 'teacher' });
const { t, locale } = useI18n();
const f = useFormat();
const api = useApiClient();
const dialog = useDialog();
const toast = useToast();
useHead({ title: () => `${t('teacher_behavior.title')} — Teacher Portal` });

const myUserId = computed(() => useAuthStore().user?.userId ?? null);
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const localDate = (d: Date) => d.toLocaleDateString('en-CA');
const todayStr = localDate(new Date());

const classes = ref<ClassOption[]>([]);
const categories = ref<Category[]>([]);
const search = ref('');
const classFilter = ref<number | null>(null);
const typeFilter = ref('');
// 20 a page on the web; 30 at a time as the app scrolls.
const list = usePagedList<BehaviorRow>(async (page, limit) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.value.trim()) query.set('search', search.value.trim());
  if (classFilter.value) query.set('classId', String(classFilter.value));
  if (typeFilter.value) query.set('type', typeFilter.value);
  try {
    const res = await api<ApiResponse<{ records: BehaviorRow[]; pagination: { total: number; page: number } }>>(`/behavior/records?${query}`);
    return { items: res.data.records, total: res.data.pagination.total };
  } catch (err) {
    dialog.error(getErrorMessage(err));
    throw err;
  }
});
const onSearch = useDebounced(() => list.reload());

// ── Form ──
const formOpen = ref(false);
const saving = ref(false);
const editing = ref<BehaviorRow | null>(null);
const formClassId = ref<number | null>(null);
const classStudents = ref<(Named & { studentId: number })[]>([]);
const form = reactive({
  studentId: null as number | null,
  categoryId: null as number | null,
  type: 'merit' as 'merit' | 'demerit',
  titleLo: '',
  titleEn: '',
  points: 5,
  incidentDate: todayStr,
  actionTaken: '',
  description: '',
  notifyParent: true,
});
const typeCategories = computed(() => categories.value.filter((c) => c.type === form.type));

const loadStudents = async () => {
  form.studentId = null;
  classStudents.value = [];
  if (!formClassId.value) return;
  const res = await api<ApiResponse<{ students: (Named & { studentId: number })[] }>>(`/students?classId=${formClassId.value}&status=active&limit=200`);
  classStudents.value = res.data.students;
};

const applyCategory = () => {
  const c = categories.value.find((x) => x.categoryId === form.categoryId);
  if (!c) return;
  form.titleLo = c.nameLo;
  form.titleEn = c.nameEn;
  form.points = c.defaultPoints;
};

const openForm = (rec?: BehaviorRow) => {
  editing.value = rec ?? null;
  formClassId.value = rec ? null : classFilter.value;
  form.studentId = rec?.student.studentId ?? null;
  form.categoryId = rec?.categoryId ?? null;
  form.type = rec?.type ?? 'merit';
  form.titleLo = rec?.titleLo ?? '';
  form.titleEn = rec?.titleEn ?? '';
  form.points = rec?.points ?? 5;
  form.incidentDate = rec ? localDate(new Date(rec.incidentDate)) : todayStr;
  form.actionTaken = rec?.actionTaken ?? '';
  form.description = rec?.description ?? '';
  form.notifyParent = true;
  formOpen.value = true;
  if (!rec && formClassId.value) loadStudents();
};

const save = async () => {
  saving.value = true;
  try {
    const body = {
      categoryId: form.categoryId ?? undefined,
      type: form.type,
      titleLo: form.titleLo,
      titleEn: form.titleEn,
      points: form.points,
      incidentDate: form.incidentDate,
      actionTaken: form.actionTaken || undefined,
      description: form.description || undefined,
    };
    if (editing.value) {
      await api(`/behavior/records/${editing.value.recordId}`, { method: 'PUT', body: { ...body, categoryId: form.categoryId } });
    } else {
      await api('/behavior/records', { method: 'POST', body: { ...body, studentId: form.studentId, notifyParent: form.notifyParent } });
    }
    formOpen.value = false;
    await (editing.value ? list.load(list.page.value) : list.reload());
    toast.success(t(editing.value ? 'toast.updated' : 'toast.created', { name: t('entity.behavior_record') }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
};

const remove = (rec: BehaviorRow) => {
  dialog.confirm({
    message: t('behavior.confirm_delete'),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.behavior_record') }),
    onConfirm: async () => {
      await api(`/behavior/records/${rec.recordId}`, { method: 'DELETE' });
      await list.load(list.page.value);
    },
  });
};

onMounted(async () => {
  const [cls, cats] = await Promise.all([
    api<ApiResponse<ClassOption[]>>('/classes/all').catch(() => ({ data: [] as ClassOption[] })),
    api<ApiResponse<{ categories: Category[] }>>('/behavior/categories').catch(() => ({ data: { categories: [] as Category[] } })),
  ]);
  classes.value = cls.data;
  categories.value = cats.data.categories;
  await list.reload();
});
</script>
