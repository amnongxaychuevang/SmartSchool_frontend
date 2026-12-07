<template>
  <div class="flex flex-col gap-5">
    <!-- One row: tabs on the left, the tab's add button on the right -->
    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <TabBar
        v-model="activeTab"
        :tabs="[
          { value: 'vehicles', label: $t('transport.fleet_title') },
          { value: 'routes', label: $t('transport.routes_title') },
        ]"
      />
      <button v-if="activeTab === 'vehicles'" type="button" class="btn-primary" @click="openVehicleModal()">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('transport.add_vehicle') }}
      </button>
      <button v-else type="button" class="btn-primary" @click="openRouteModal()">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        {{ $t('transport.add_route') }}
      </button>
    </div>

    <!-- Vehicles -->
    <section v-if="activeTab === 'vehicles'" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('transport.plate_number') }}</th>
              <th>{{ $t('transport.model') }}</th>
              <th class="text-right">{{ $t('transport.capacity') }}</th>
              <th>{{ $t('transport.driver') }}</th>
              <th>{{ $t('transport.phone') }}</th>
              <th>{{ $t('transport.col_status') }}</th>
              <th class="text-right">{{ $t('transport.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!vehicles.length" :colspan="8" icon="bus" :title="$t('transport.no_vehicles')" />
            <tr v-for="(v, i) in vehicles" :key="v.vehicleId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
              <td class="font-bold text-sm text-primary tnum whitespace-nowrap">{{ v.plateNumber }}</td>
              <td class="text-sm text-ink">{{ v.model || '—' }}</td>
              <td class="text-right text-sm tnum whitespace-nowrap">{{ v.capacity }} {{ $t('transport.seats') }}</td>
              <td class="text-sm text-ink whitespace-nowrap">{{ v.driverName || '—' }}</td>
              <td class="text-sm text-ink-muted tnum whitespace-nowrap">{{ v.driverPhone || '—' }}</td>
              <td>
                <StatusBadge
                  :status="v.status"
                  :tone="v.status === 'active' ? 'success' : 'warning'"
                  :label="v.status === 'active' ? $t('transport.status_active') : $t('transport.status_maintenance')"
                />
              </td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openVehicleModal(v)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="deleteVehicle(v)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Routes -->
    <section v-else class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('transport.col_route') }}</th>
              <th>{{ $t('transport.assigned_vehicle') }}</th>
              <th>{{ $t('transport.model') }}</th>
              <th>{{ $t('transport.stops_label') }}</th>
              <th class="text-right">{{ $t('transport.enrolled_students') }}</th>
              <th class="text-right">{{ $t('transport.col_actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!routes.length" :colspan="7" :title="$t('transport.no_routes')" />
            <tr v-for="(r, i) in routes" :key="r.routeId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
              <td class="font-semibold text-sm text-ink">{{ routeName(r) }}</td>
              <td class="font-bold text-sm text-primary tnum whitespace-nowrap">{{ r.vehicle?.plateNumber || '—' }}</td>
              <td class="text-sm text-ink-muted whitespace-nowrap">{{ r.vehicle?.model || '—' }}</td>
              <td class="text-xs text-ink-muted">
                <!-- Stops in travel order, on one line -->
                <ol v-if="r.stops && r.stops.length" class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <li v-for="(stop, idx) in r.stops" :key="idx" class="flex items-center gap-1.5 whitespace-nowrap">
                    <svg v-if="idx !== 0" xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-ink-subtle shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
                    <span class="tnum font-semibold text-ink">{{ stop.time }}</span>
                    <span>{{ pick(stop.nameLo, stop.nameEn) }}</span>
                  </li>
                </ol>
                <span v-else class="text-ink-subtle">—</span>
              </td>
              <td class="text-right text-sm tnum">{{ r._count?.busStudents ?? 0 }}</td>
              <td class="text-right whitespace-nowrap">
                <div class="inline-flex items-center justify-end gap-1">
                  <IconButton icon="edit" :label="$t('common.edit')" @click="openRouteModal(r)" />
                  <IconButton icon="delete" :label="$t('common.delete')" @click="deleteRoute(r)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Modal: add / edit a vehicle -->
    <AppModal :open="vehicleModalOpen" :title="editingVehicleId ? $t('transport.modal_edit_vehicle') : $t('transport.modal_add_vehicle')" @update:open="vehicleModalOpen = $event">
      <form id="transport-vehicle-form" class="flex flex-col gap-4" @submit.prevent="submitVehicle">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('transport.plate_number')" required>
            <input :id="id" v-model.trim="vehicleForm.plateNumber" type="text" class="input-field" required :placeholder="$t('transport.plate_ph')">
          </FormField>
          <FormField v-slot="{ id }" :label="$t('transport.model')">
            <input :id="id" v-model.trim="vehicleForm.model" type="text" class="input-field" :placeholder="$t('transport.model_ph')">
          </FormField>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('transport.capacity')" required>
            <input :id="id" v-model.number="vehicleForm.capacity" type="number" min="5" max="60" class="input-field" required>
          </FormField>
          <FormField v-slot="{ id }" :label="$t('transport.col_status')" required>
            <AppSelect :id="id" v-model="vehicleForm.status" class="input-field" required>
              <option value="active">{{ $t('transport.status_active') }}</option>
              <option value="maintenance">{{ $t('transport.status_maintenance') }}</option>
            </AppSelect>
          </FormField>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField v-slot="{ id }" :label="$t('transport.driver_name')" required>
            <input :id="id" v-model.trim="vehicleForm.driverName" type="text" class="input-field" required :placeholder="$t('transport.driver_name_ph')">
          </FormField>
          <FormField v-slot="{ id }" :label="$t('transport.driver_phone')" required>
            <input :id="id" v-model.trim="vehicleForm.driverPhone" type="text" class="input-field" required :placeholder="$t('transport.driver_phone_ph')">
          </FormField>
        </div>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="vehicleModalOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="transport-vehicle-form" class="btn-primary" :disabled="saving"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ saving ? $t('common.saving') : $t('common.save') }}</button>
      </template>
    </AppModal>

    <!-- Modal: add / edit a route -->
    <AppModal :open="routeModalOpen" :title="editingRouteId ? $t('transport.modal_edit_route') : $t('transport.modal_add_route')" size="xl" @update:open="routeModalOpen = $event">
      <form id="transport-route-form" class="flex flex-col gap-4" @submit.prevent="submitRoute">
        <FormField v-slot="{ id }" :label="$t('transport.route_name_lo')" required>
          <input :id="id" v-model.trim="routeForm.routeNameLo" type="text" class="input-field" required :placeholder="$t('transport.route_name_lo_ph')">
        </FormField>
        <FormField v-slot="{ id }" :label="$t('transport.route_name_en')" required>
          <input :id="id" v-model.trim="routeForm.routeNameEn" type="text" class="input-field" required :placeholder="$t('transport.route_name_en_ph')">
        </FormField>
        <FormField v-slot="{ id }" :label="$t('transport.assigned_vehicle')">
          <AppSelect :id="id" v-model="routeForm.vehicleId" class="input-field">
            <option :value="undefined">{{ $t('transport.select_vehicle_ph') }}</option>
            <option v-for="v in vehicles" :key="v.vehicleId" :value="v.vehicleId">{{ v.plateNumber }}{{ v.model ? ` (${v.model})` : '' }}</option>
          </AppSelect>
        </FormField>
        <FormField v-slot="{ id }" :label="$t('transport.route_desc')">
          <textarea :id="id" v-model.trim="routeForm.description" class="input-field" rows="2" />
        </FormField>

        <!-- Stops in travel order: each student's pickup / drop-off is picked from these -->
        <fieldset class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2">
            <legend class="text-sm font-semibold">{{ $t('transport.stops_label') }}</legend>
            <button type="button" class="btn-secondary text-xs" @click="addStop">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
              {{ $t('transport.add_stop') }}
            </button>
          </div>
          <p v-if="!routeForm.stops.length" class="text-xs text-ink-subtle">{{ $t('transport.no_stops') }}</p>
          <div v-for="(stop, idx) in routeForm.stops" :key="stop.key" class="grid grid-cols-[1.5rem_auto_6rem_1fr_1fr_auto] items-center gap-2">
            <span class="text-xs tnum text-ink-subtle text-center">{{ idx + 1 }}</span>
            <!-- Select this stop, then click the map to pin it -->
            <button
              type="button"
              class="h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              :class="activeStop === idx ? 'border-warning-line bg-warning-soft text-warning' : stop.lat != null ? 'border-success-line bg-success-soft text-success' : 'border-line text-ink-muted hover:bg-surface-2'"
              :aria-pressed="activeStop === idx"
              @click="activeStop = activeStop === idx ? null : idx"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              {{ stop.lat != null ? $t('transport.pinned') : $t('transport.pin_stop') }}
            </button>
            <input v-model="stop.time" type="time" class="input-field" :aria-label="$t('transport.stop_time')">
            <input v-model.trim="stop.nameLo" type="text" maxlength="150" class="input-field" required :placeholder="$t('transport.stop_name_lo')" :aria-label="$t('transport.stop_name_lo')">
            <input v-model.trim="stop.nameEn" type="text" maxlength="150" class="input-field" :placeholder="$t('transport.stop_name_en')" :aria-label="$t('transport.stop_name_en')">
            <IconButton icon="delete" :label="$t('common.delete')" @click="removeStop(idx)" />
          </div>
          <StopMapPicker v-if="routeModalOpen" :stops="routeForm.stops" :active-index="activeStop" @pick="onPickStop" />
        </fieldset>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="routeModalOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="transport-route-form" class="btn-primary" :disabled="saving"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> {{ saving ? $t('common.saving') : $t('common.save') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted } from 'vue';
import AppModal from '../../../components/AppModal.vue';
import StopMapPicker from '../../../components/transport/StopMapPicker.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { getErrorMessage } from '../../../utils/errors';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.transportVehicles') });
const dialog = useDialog();
const toast = useToast();
const apiClient = useApiClient();
const { pick, routeName, fetchVehicles, fetchRoutes } = useTransport();

const route = useRoute();
const router = useRouter();
// ?tab=routes keeps the routes tab open across a refresh.
const activeTab = ref<'vehicles' | 'routes'>(route.query.tab === 'routes' ? 'routes' : 'vehicles');
watch(activeTab, (tab) => router.replace({ query: { ...route.query, tab: tab === 'routes' ? 'routes' : undefined } }));

const vehicles = ref<any[]>([]);
const routes = ref<any[]>([]);
const saving = ref(false);

async function loadVehicles() {
  try {
    vehicles.value = await fetchVehicles();
  } catch (err) {
    console.error('Error fetching vehicles:', err);
  }
}
async function loadRoutes() {
  try {
    routes.value = await fetchRoutes();
  } catch (err) {
    console.error('Error fetching routes:', err);
  }
}

// ── Vehicles ──
const vehicleModalOpen = ref(false);
const editingVehicleId = ref<number | null>(null);
const vehicleForm = reactive({ plateNumber: '', model: '', capacity: 15, driverName: '', driverPhone: '', status: 'active' });

function openVehicleModal(v?: any) {
  editingVehicleId.value = v?.vehicleId ?? null;
  vehicleForm.plateNumber = v?.plateNumber ?? '';
  vehicleForm.model = v?.model ?? '';
  vehicleForm.capacity = v?.capacity ?? 15;
  vehicleForm.driverName = v?.driverName ?? '';
  vehicleForm.driverPhone = v?.driverPhone ?? '';
  vehicleForm.status = v?.status ?? 'active';
  vehicleModalOpen.value = true;
}

async function submitVehicle() {
  saving.value = true;
  try {
    if (editingVehicleId.value) {
      await apiClient(`${API_ENDPOINTS.bus.vehicles}/${editingVehicleId.value}`, { method: 'PUT', body: vehicleForm });
    } else {
      await apiClient(API_ENDPOINTS.bus.vehicles, { method: 'POST', body: vehicleForm });
    }
    vehicleModalOpen.value = false;
    // Routes show the vehicle's plate, so reload both.
    toast.success(t(editingVehicleId.value ? 'toast.updated' : 'toast.created', { name: t('entity.vehicle') }));
    await Promise.all([loadVehicles(), loadRoutes()]);
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
}

function deleteVehicle(v: any) {
  dialog.confirm({
    message: t('transport.confirm_delete_vehicle'),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.vehicle') }),
    onConfirm: async () => {
      await apiClient(`${API_ENDPOINTS.bus.vehicles}/${v.vehicleId}`, { method: 'DELETE' });
      await Promise.all([loadVehicles(), loadRoutes()]);
    },
  });
}

// ── Routes ──
const routeModalOpen = ref(false);
const editingRouteId = ref<number | null>(null);
interface StopRow { key: number; time: string; nameLo: string; nameEn: string; lat: number | null; lng: number | null }
let stopKey = 0;
const routeForm = reactive({
  routeNameLo: '',
  routeNameEn: '',
  vehicleId: undefined as number | undefined,
  description: '',
  stops: [] as StopRow[],
});

// The stop being pinned: a click on the map places it.
const activeStop = ref<number | null>(null);

function addStop() {
  routeForm.stops.push({ key: ++stopKey, time: '', nameLo: '', nameEn: '', lat: null, lng: null });
  activeStop.value = routeForm.stops.length - 1;
}
function removeStop(idx: number) {
  routeForm.stops.splice(idx, 1);
  activeStop.value = null;
}
function onPickStop(idx: number, lat: number, lng: number) {
  const stop = routeForm.stops[idx];
  if (!stop) return;
  stop.lat = lat;
  stop.lng = lng;
}

function openRouteModal(r?: any) {
  editingRouteId.value = r?.routeId ?? null;
  routeForm.routeNameLo = r?.routeNameLo ?? '';
  routeForm.routeNameEn = r?.routeNameEn ?? '';
  routeForm.vehicleId = r ? (r.vehicleId ?? undefined) : vehicles.value[0]?.vehicleId;
  routeForm.description = r?.description ?? '';
  routeForm.stops = (Array.isArray(r?.stops) ? r.stops : []).map((s: any) => ({
    key: ++stopKey,
    time: s.time ?? '',
    nameLo: s.nameLo ?? '',
    nameEn: s.nameEn ?? '',
    lat: typeof s.lat === 'number' ? s.lat : null,
    lng: typeof s.lng === 'number' ? s.lng : null,
  }));
  activeStop.value = null;
  routeModalOpen.value = true;
}

async function submitRoute() {
  saving.value = true;
  try {
    const body = {
      routeNameLo: routeForm.routeNameLo,
      routeNameEn: routeForm.routeNameEn,
      vehicleId: routeForm.vehicleId ?? null,
      description: routeForm.description,
      // Kept in the order shown; an empty row is dropped rather than refused.
      stops: routeForm.stops
        .filter((s) => s.nameLo.trim())
        .map((s) => ({ time: s.time, nameLo: s.nameLo.trim(), nameEn: s.nameEn.trim(), lat: s.lat, lng: s.lng })),
    };
    if (editingRouteId.value) {
      await apiClient(`${API_ENDPOINTS.bus.routes}/${editingRouteId.value}`, { method: 'PUT', body });
    } else {
      await apiClient(API_ENDPOINTS.bus.routes, { method: 'POST', body });
    }
    routeModalOpen.value = false;
    await loadRoutes();
    toast.success(t(editingRouteId.value ? 'toast.updated' : 'toast.created', { name: t('entity.route') }));
  } catch (err) {
    dialog.error(getErrorMessage(err));
  } finally {
    saving.value = false;
  }
}

function deleteRoute(r: any) {
  dialog.confirm({
    message: t('transport.confirm_delete_route', { name: routeName(r) }),
    tone: 'danger',
    confirmLabel: t('common.delete'),
    successMessage: t('toast.deleted', { name: t('entity.route') }),
    onConfirm: async () => {
      await apiClient(`${API_ENDPOINTS.bus.routes}/${r.routeId}`, { method: 'DELETE' });
      await loadRoutes();
    },
  });
}

onMounted(() => {
  loadVehicles();
  loadRoutes();
});
</script>
