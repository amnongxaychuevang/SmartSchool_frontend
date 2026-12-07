<template>
  <div class="flex flex-col gap-5">
    <div class="flex items-center gap-3 flex-wrap">
      <SearchInput
        v-model="search"
        class="w-full sm:w-80"
        :placeholder="$t('transport.search_students_ph')"
        @input="onSearch"
        @clear="onSearch"
      />
      <input
        v-model="dateFilter"
        type="date"
        class="input-field w-full sm:w-44"
        :aria-label="$t('transport.col_date')"
        @change="load(1)"
      >
      <TransportActions class="ml-auto" @scanned="load(page)" />
    </div>

    <section class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('transport.col_date') }}</th>
              <th class="w-10" />
              <th>{{ $t('transport.col_student') }}</th>
              <th>{{ $t('transport.col_direction') }}</th>
              <th>{{ $t('transport.col_vehicle') }}</th>
              <th>{{ $t('transport.col_board_time') }}</th>
              <th class="whitespace-nowrap">{{ $t('transport.col_board_stop') }}</th>
              <th>{{ $t('transport.col_alight_time') }}</th>
              <th class="whitespace-nowrap">{{ $t('transport.col_alight_stop') }}</th>
              <th>{{ $t('transport.col_status') }}</th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow v-if="!trips.length" :colspan="11" :title="search || dateFilter ? $t('common.no_results') : $t('transport.empty_logs')" />
            <tr v-for="(trip, i) in trips" :key="`${trip.studentId}-${trip.date}-${trip.direction}`">
              <td class="text-center tnum text-ink-subtle text-xs">{{ (page - 1) * pageSize + i + 1 }}</td>
              <td class="text-sm tnum text-ink whitespace-nowrap">{{ f.date(trip.date) }}</td>
              <td><PersonAvatar :name="studentName(trip.student)" :photo-url="trip.student?.photoUrl" size="sm" /></td>
              <td class="whitespace-nowrap">
                <p class="font-semibold text-sm text-ink leading-tight">{{ studentName(trip.student) }}</p>
                <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ trip.student?.studentCode }}</p>
              </td>
              <td class="text-sm text-ink-muted whitespace-nowrap">{{ trip.direction === 'to_school' ? $t('transport.to_school') : $t('transport.to_home') }}</td>
              <td class="text-sm font-semibold text-ink tnum whitespace-nowrap">{{ trip.vehicle?.plateNumber || '—' }}</td>
              <td class="text-sm font-semibold tnum text-ink whitespace-nowrap">{{ trip.boardTime ? formatTime(trip.boardTime) : '—' }}</td>
              <td class="text-sm text-ink-muted whitespace-nowrap">{{ trip.boardLocation ? stopName(trip.route, trip.boardLocation) : '—' }}</td>
              <td class="text-sm font-semibold tnum text-ink whitespace-nowrap">{{ trip.alightTime ? formatTime(trip.alightTime) : '—' }}</td>
              <td class="text-sm text-ink-muted whitespace-nowrap">{{ trip.alightLocation ? stopName(trip.route, trip.alightLocation) : '—' }}</td>
              <td><StatusBadge :status="tripStatus(trip)" :label="tripStatusLabel(trip)" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :current-page="page"
        :total-pages="totalPages"
        :total="total"
        :page-size="pageSize"
        @update:page="load"
        @update:page-size="(size) => { pageSize = size; }"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import TransportActions from '../../../components/transport/TransportActions.vue';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.transportLogs') });
const apiClient = useApiClient();
const f = useFormat();
const { studentName, stopName, formatTime } = useTransport();

// One row per trip: a student's boarding and alighting on one day, in one direction.
const trips = ref<any[]>([]);
const search = ref('');
const dateFilter = ref('');
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const totalPages = ref(1);

async function load(p = 1) {
  page.value = p;
  try {
    const query: Record<string, string | number> = { page: p, limit: pageSize.value };
    if (search.value.trim()) query.search = search.value.trim();
    if (dateFilter.value) query.date = dateFilter.value;
    const res = await apiClient<any>(API_ENDPOINTS.bus.trips, { query });
    trips.value = res.data.trips;
    total.value = res.data.pagination.total;
    totalPages.value = Math.max(1, res.data.pagination.totalPages);
  } catch (err) {
    console.error('Error fetching bus trips:', err);
  }
}

let searchTimer: ReturnType<typeof setTimeout> | undefined;
function onSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => load(1), 300);
}

// Still on the bus = boarded with no alighting yet.
const tripStatus = (trip: any) => (trip.alightTime ? 'alighted' : trip.boardTime ? 'onboard' : 'missing');
const tripStatusLabel = (trip: any) => {
  if (trip.alightTime) return t('transport.status_alighted');
  if (trip.boardTime) return t('transport.status_onboard');
  return t('transport.no_board_scan');
};

// New taps arrive while the page is open; refresh the page being looked at.
let pollTimer: ReturnType<typeof setInterval> | null = null;
onMounted(() => {
  load(1);
  pollTimer = setInterval(() => { if (!document.hidden) load(page.value); }, TRANSPORT_POLL_MS);
});
onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
  clearTimeout(searchTimer);
});
</script>
