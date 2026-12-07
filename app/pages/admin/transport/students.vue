<template>
  <div class="flex flex-col gap-5">
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput
        v-model="search"
        class="w-full sm:w-80"
        :placeholder="$t('transport.search_students_ph')"
      />
      <AppSelect v-model.number="routeFilter" class="input-field w-full sm:w-56" :aria-label="$t('transport.col_route')">
        <option :value="0">{{ $t('transport.all_routes') }}</option>
        <option v-for="r in routes" :key="r.routeId" :value="r.routeId">{{ routeName(r) }}</option>
      </AppSelect>
      <AppSelect v-model.number="classFilter" class="input-field w-full sm:w-44" :aria-label="$t('transport.col_class')">
        <option :value="0">{{ $t('transport.all_classes') }}</option>
        <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ className(c) }}</option>
      </AppSelect>
      <button type="button" class="btn-primary ml-auto" @click="openAssignModal()">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('transport.assign_student') }}
      </button>
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th class="w-10" />
              <th>{{ $t('transport.col_student') }}</th>
              <th>{{ $t('transport.col_class') }}</th>
              <th>{{ $t('transport.col_card') }}</th>
              <th>{{ $t('transport.col_route') }}</th>
              <th>{{ $t('transport.col_pickup') }}</th>
              <th>{{ $t('transport.col_dropoff') }}</th>
              <th class="text-right">{{ $t('transport.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!rows.length" :colspan="9" :title="search || routeFilter || classFilter ? $t('common.no_results') : $t('transport.empty_students')" />
            <tr v-for="(bs, i) in pageRows" :key="bs.id">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td><PersonAvatar :name="studentName(bs.student)" :photo-url="bs.student.photoUrl" size="sm" /></td>
              <td class="whitespace-nowrap">
                <p class="font-semibold text-sm text-ink leading-tight">{{ studentName(bs.student) }}</p>
                <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ bs.student.studentCode }}</p>
              </td>
              <td class="text-sm text-ink-muted whitespace-nowrap">{{ className(bs.student.classStudents?.[0]?.class) || '—' }}</td>
              <td class="text-xs">
                <span v-if="bs.student.cards?.[0]" class="font-mono tnum font-semibold text-ink">{{ bs.student.cards[0].cardUid }}</span>
                <span v-else class="text-ink-subtle">{{ $t('transport.no_card') }}</span>
              </td>
              <td class="text-sm font-semibold text-ink">{{ routeName(bs.route) || '—' }}</td>
              <td class="text-sm text-ink-muted">{{ stopLabel(bs.route, bs.pickupStop) }}</td>
              <td class="text-sm text-ink-muted">{{ stopLabel(bs.route, bs.dropoffStop) }}</td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openAssignModal(bs)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="removeBusStudent(bs.studentId)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :current-page="page"
        :total-pages="totalPages"
        :total="rows.length"
        :page-size="pageSize"
        @update:page="page = $event"
        @update:page-size="onPageSizeChange"
      />
    </section>

    <!-- Modal: assign a student to a route -->
    <AppModal :open="assignModalOpen" :title="editingLabel ? $t('transport.modal_edit_assign') : $t('transport.modal_assign')" @update:open="assignModalOpen = $event">
      <form id="transport-assign-form" class="flex flex-col gap-4" @submit.prevent="submitAssign">
        <!-- A class narrows the student list. Editing keeps the student, so both show it read-only. -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField :label="$t('transport.col_student')" for="bus-student" required>
            <input v-if="editingLabel" id="bus-student" type="text" class="input-field" :value="editingLabel" readonly>
            <StudentPicker v-else :key="pickerKey" v-model="assignForm.studentId" input-id="bus-student" :class-id="assignClassId || null" />
          </FormField>
          <FormField v-slot="{ id }" :label="$t('transport.col_class')">
            <AppSelect :id="id" v-model.number="assignClassId" class="input-field" :disabled="!!editingLabel" @change="onClassChange">
              <!-- Editing a student who is in no class shows a dash, not "all classes" -->
              <option :value="0">{{ editingLabel ? '—' : $t('transport.all_classes') }}</option>
              <option v-for="c in classes" :key="c.classId" :value="c.classId">{{ className(c) }}</option>
            </AppSelect>
          </FormField>
        </div>
        <FormField v-slot="{ id }" :label="$t('transport.col_route')" required>
          <AppSelect :id="id" v-model="assignForm.routeId" class="input-field" required @change="onRouteChange">
            <option v-for="r in routes" :key="r.routeId" :value="r.routeId">{{ routeName(r) }}</option>
          </AppSelect>
        </FormField>
        <div class="grid grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('transport.pickup_stop')">
            <AppSelect :id="id" v-model="assignForm.pickupStop" class="input-field">
              <option value="">{{ $t('transport.select_stop') }}</option>
              <option v-for="o in stopOptions(assignForm.pickupStop)" :key="o.value" :value="o.value">{{ o.label }}</option>
            </AppSelect>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('transport.dropoff_stop')">
            <AppSelect :id="id" v-model="assignForm.dropoffStop" class="input-field">
              <option value="">{{ $t('transport.select_stop') }}</option>
              <option v-for="o in stopOptions(assignForm.dropoffStop)" :key="o.value" :value="o.value">{{ o.label }}</option>
            </AppSelect>
          </FormField>
        </div>
        <p v-if="!selectedRouteStops.length" class="text-xs text-ink-subtle">{{ $t('transport.route_has_no_stops') }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="assignModalOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="transport-assign-form" class="btn-primary" :disabled="saving || !assignForm.studentId"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ saving ? $t('common.saving') : $t('common.save') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue';
import AppModal from '../../../components/AppModal.vue';
import StudentPicker from '../../../components/StudentPicker.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { getErrorMessage } from '../../../utils/errors';
import { adminRepository } from '../../../infrastructure/api/AdminRepository';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.transportStudents') });
const dialog = useDialog();
const toast = useToast();
const apiClient = useApiClient();
const { pick, studentName, routeName, className, fetchBusStudents, fetchRoutes } = useTransport();

const busStudents = ref<any[]>([]);
const routes = ref<any[]>([]);
const search = ref('');
const routeFilter = ref(0);
const classFilter = ref(0);

// The bus roster is small (one school's riders), so it is filtered here rather than on the server.
const rows = computed(() => {
  const q = search.value.trim().toLowerCase();
  return busStudents.value.filter((bs) => {
    if (routeFilter.value && bs.routeId !== routeFilter.value && bs.route?.routeId !== routeFilter.value) return false;
    if (classFilter.value && bs.student.classStudents?.[0]?.class?.classId !== classFilter.value) return false;
    if (!q) return true;
    const s = bs.student;
    return [s.fullNameLo, s.fullNameEn, s.studentCode].some((v) => v?.toLowerCase().includes(q));
  });
});

// Pages of the filtered list; a new search or route starts again at page 1.
const page = ref(1);
const pageSize = ref(20);
const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / pageSize.value)));
const pageRows = computed(() => rows.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
watch([search, routeFilter, classFilter], () => { page.value = 1; });
// Removing the last rider of the last page moves back a page.
watch(totalPages, (n) => { if (page.value > n) page.value = n; });
function onPageSizeChange(size: number) {
  pageSize.value = size;
  page.value = 1;
}

async function loadStudents() {
  try {
    busStudents.value = await fetchBusStudents();
  } catch (err) {
    console.error('Error fetching bus students:', err);
  }
}

async function loadRoutes() {
  try {
    routes.value = await fetchRoutes();
  } catch (err) {
    console.error('Error fetching routes:', err);
  }
}

// ── Assign / remove ──
const assignModalOpen = ref(false);
const saving = ref(false);
const assignForm = reactive({
  studentId: null as number | null,
  routeId: undefined as number | undefined,
  pickupStop: '',
  dropoffStop: '',
});

// Edit label of the student being edited; empty when adding a new rider.
const editingLabel = ref('');
const pickerKey = ref(0);

// Classes for the modal's class filter; 0 = every class.
const classes = ref<any[]>([]);
const assignClassId = ref(0);
async function loadClasses() {
  try {
    classes.value = (await adminRepository.getClasses({ limit: 200 })).classes || [];
  } catch {
    // The class filter is optional; searching by name still works without it.
  }
}
// Another class: the chosen student may not be in it, so the picker starts again.
function onClassChange() {
  assignForm.studentId = null;
  pickerKey.value += 1;
}

function openAssignModal(bs?: any) {
  editingLabel.value = bs ? `${studentName(bs.student)} · ${bs.student.studentCode}` : '';
  assignClassId.value = bs?.student?.classStudents?.[0]?.class?.classId ?? 0;
  pickerKey.value += 1;
  assignForm.studentId = bs?.studentId ?? null;
  assignForm.routeId = bs?.routeId ?? (routeFilter.value || routes.value[0]?.routeId);
  // Older rows may hold the English name: point them at the stop's stored (Lao) name.
  const stops = routeById(assignForm.routeId)?.stops;
  const canonical = (v?: string | null) => (v ? findStop(Array.isArray(stops) ? stops : [], v)?.nameLo ?? v : '');
  assignForm.pickupStop = canonical(bs?.pickupStop);
  assignForm.dropoffStop = canonical(bs?.dropoffStop);
  assignModalOpen.value = true;
}

// Stops are defined on the route (Vehicles & Routes page); a rider picks one of them.
// The Lao name is stored; it is shown in the reader's language.
const routeById = (id?: number | null) => routes.value.find((r) => r.routeId === id);
const selectedRouteStops = computed<any[]>(() => {
  const stops = routeById(assignForm.routeId)?.stops;
  return Array.isArray(stops) ? stops : [];
});
const findStop = (stops: any[], value?: string | null) => stops.find((s) => s.nameLo === value || s.nameEn === value);
function stopOptions(current: string) {
  const opts = selectedRouteStops.value.map((s) => ({ value: s.nameLo as string, label: `${s.time ? `${s.time} · ` : ''}${pick(s.nameLo, s.nameEn)}` }));
  // A stop saved before (free text, or since removed from the route) stays selectable.
  if (current && !findStop(selectedRouteStops.value, current)) opts.unshift({ value: current, label: current });
  return opts;
}
function stopLabel(route: any, value?: string | null) {
  if (!value) return '—';
  const stop = findStop(Array.isArray(route?.stops) ? route.stops : [], value);
  return stop ? pick(stop.nameLo, stop.nameEn) : value;
}
function onRouteChange() {
  // Stops of another route do not apply to the new one.
  if (!findStop(selectedRouteStops.value, assignForm.pickupStop)) assignForm.pickupStop = '';
  if (!findStop(selectedRouteStops.value, assignForm.dropoffStop)) assignForm.dropoffStop = '';
}

async function submitAssign() {
  if (!assignForm.studentId) return;
  saving.value = true;
  try {
    await apiClient(API_ENDPOINTS.bus.students, { method: 'POST', body: assignForm });
    assignModalOpen.value = false;
    toast.success(t('toast.created', { name: t('entity.bus_rider') }));
    await loadStudents();
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
}

function removeBusStudent(studentId: number) {
  dialog.confirm({
    message: t('transport.confirm_remove_student'),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.bus_rider') }),
    onConfirm: async () => {
      await apiClient(`${API_ENDPOINTS.bus.students}/${studentId}`, { method: 'DELETE' });
      await loadStudents();
    },
  });
}

onMounted(() => {
  loadStudents();
  loadRoutes();
  loadClasses();
});
</script>
