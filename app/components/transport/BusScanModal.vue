<template>
  <!-- Card tap simulator: records a board / alight scan as if made on the bus reader. -->
  <AppModal :open="open" :title="$t('transport.modal_simulator')" @update:open="emit('update:open', $event)">
    <form id="transport-scan-form" class="flex flex-col gap-4" @submit.prevent="submitCardScan">
      <p class="p-3 rounded-lg bg-primary-soft border border-primary/20 text-xs text-primary">
        {{ $t('transport.simulator_tip') }}
      </p>

      <FormField v-slot="{ id }" :label="$t('transport.select_vehicle')" required>
        <AppSelect :id="id" v-model="scanForm.vehicleId" class="input-field" required>
          <option v-for="v in vehicles" :key="v.vehicleId" :value="v.vehicleId">
            {{ v.plateNumber }}{{ v.model ? ` (${v.model})` : '' }} - {{ $t('transport.driver') }}: {{ v.driverName }}
          </option>
        </AppSelect>
      </FormField>

      <FormField v-slot="{ id }" :label="$t('transport.card_uid')" required>
        <input :id="id" v-model.trim="scanForm.cardUid" type="text" class="input-field" required autocomplete="off" :placeholder="$t('transport.card_uid_ph')" @keydown="onCardKey">
      </FormField>

      <div class="grid grid-cols-2 gap-4">
        <FormField v-slot="{ id }" :label="$t('transport.col_action')" required>
          <AppSelect :id="id" v-model="scanForm.logType" class="input-field" required>
            <option value="board">{{ $t('transport.board_action') }}</option>
            <option value="alight">{{ $t('transport.alight_action') }}</option>
          </AppSelect>
        </FormField>
        <FormField v-slot="{ id }" :label="$t('transport.col_direction')" required>
          <AppSelect :id="id" v-model="scanForm.direction" class="input-field" required>
            <option value="to_school">{{ $t('transport.to_school') }}</option>
            <option value="to_home">{{ $t('transport.to_home') }}</option>
          </AppSelect>
        </FormField>
      </div>

      <FormField v-slot="{ id }" :label="$t('transport.location')">
        <input :id="id" v-model.trim="scanForm.location" type="text" class="input-field" :placeholder="$t('transport.location_ph')">
      </FormField>

      <p
        v-if="feedback"
        :role="feedback.ok ? 'status' : 'alert'"
        class="p-3 rounded-lg border text-xs font-semibold"
        :class="feedback.ok ? 'bg-success-soft border-success-line text-success' : 'bg-danger-soft border-danger-line text-danger'"
      >
        {{ feedback.text }}
      </p>
    </form>
    <template #footer>
      <button type="button" class="btn-secondary" @click="emit('update:open', false)">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        {{ $t('common.close') }}
      </button>
      <button type="submit" form="transport-scan-form" class="btn-primary" :disabled="scanning">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ scanning ? $t('common.loading') : $t('transport.tap_card') }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue';
import AppModal from '../AppModal.vue';
import { useApiClient } from '../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../infrastructure/api/endpoints';
import { getScanErrorMessage } from '../../utils/errors';
import { applyScannerKey } from '../../utils/scannerKeys';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean]; scanned: [] }>();

const { t } = useI18n();
const apiClient = useApiClient();
const { studentName, fetchVehicles } = useTransport();

const vehicles = ref<any[]>([]);
const scanning = ref(false);
const feedback = ref<{ ok: boolean; text: string } | null>(null);
const scanForm = reactive({
  vehicleId: undefined as number | undefined,
  cardUid: '',
  logType: 'board' as 'board' | 'alight',
  direction: 'to_school' as 'to_school' | 'to_home',
  location: '',
});

// The vehicle list is loaded when the modal first opens.
watch(() => props.open, async (isOpen) => {
  if (!isOpen) return;
  feedback.value = null;
  if (vehicles.value.length) return;
  try {
    vehicles.value = await fetchVehicles();
    if (!scanForm.vehicleId) scanForm.vehicleId = vehicles.value[0]?.vehicleId;
  } catch (err) {
    console.error('Error fetching vehicles:', err);
  }
});

// USB card readers type through the Windows layout; read the physical keys so a Lao layout still works.
function onCardKey(event: KeyboardEvent) {
  const next = applyScannerKey(event, scanForm.cardUid);
  if (next !== null) scanForm.cardUid = next;
}

async function submitCardScan() {
  scanning.value = true;
  feedback.value = null;
  try {
    const res = await apiClient<any>(API_ENDPOINTS.bus.scan, { method: 'POST', body: scanForm });
    const log = res?.data?.log || res?.log;
    const action = scanForm.logType === 'board' ? t('transport.board_action') : t('transport.alight_action');
    feedback.value = { ok: true, text: t('transport.tap_success', { name: studentName(log?.student), action }) };
    scanForm.cardUid = '';
    emit('scanned');
  } catch (err) {
    feedback.value = { ok: false, text: `${t('transport.error_scan')}: ${getScanErrorMessage(err, t, t('common.error'))}` };
  } finally {
    scanning.value = false;
  }
}
</script>
