<template>
  <div class="flex flex-col gap-5">
    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard :title="$t('transport.vehicles_count')" :value="f.number(vehicleCount)" color-class="bg-primary">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('transport.routes_count')" :value="f.number(routeCount)" color-class="bg-ink-muted">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('transport.enrolled_students')" :value="f.number(live.manifest.length)" color-class="bg-warning">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
        </template>
      </StatCard>
      <StatCard :title="$t('transport.onboard_live')" :value="f.number(live.currentlyOnboard)" color-class="bg-success">
        <template #icon>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
        </template>
      </StatCard>
    </div>

    <!-- Live manifest -->
    <section class="panel p-5 flex flex-col gap-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="font-bold text-base text-ink">{{ $t('transport.manifest_title') }}</h3>
          <p class="text-xs text-ink-muted">{{ $t('transport.manifest_subtitle') }}</p>
        </div>
        <TransportActions @scanned="loadManifest" />
      </div>

      <EmptyState v-if="!live.manifest.length" icon="bus" :title="$t('transport.empty_students')" />
      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        <div
          v-for="item in live.manifest"
          :key="item.student.studentId"
          class="p-4 rounded-lg border flex flex-col gap-3"
          :class="manifestCardClass(item.status)"
        >
          <div class="flex items-start gap-3">
            <PersonAvatar :name="studentName(item.student)" :photo-url="item.student.photoUrl" size="sm" />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-sm text-ink leading-tight truncate">{{ studentName(item.student) }}</p>
              <p class="text-[10px] text-ink-muted font-mono tnum leading-tight mt-0.5">{{ item.student.studentCode }}</p>
              <p class="text-xs text-ink-muted mt-1 truncate">{{ routeName(item.route) || $t('transport.no_route') }}</p>
            </div>
            <StatusBadge :status="item.status" :label="statusLabel(item.status)" />
          </div>
          <div class="text-xs text-ink-muted border-t border-line pt-2 flex items-center justify-between gap-2">
            <span class="truncate">{{ $t('transport.pickup_label') }}: {{ item.pickupStop || '—' }}</span>
            <span v-if="item.lastLog" class="tnum font-semibold text-ink">{{ formatTime(item.lastLog.logTime) }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import TransportActions from '../../../components/transport/TransportActions.vue';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.transportLive') });
const f = useFormat();
const { studentName, routeName, formatTime, fetchVehicles, fetchRoutes, fetchManifest } = useTransport();

const vehicleCount = ref(0);
const routeCount = ref(0);
const live = ref<{ currentlyOnboard: number; manifest: any[] }>({ currentlyOnboard: 0, manifest: [] });

const statusLabel = (st: string) => {
  if (st === 'onboard') return t('transport.status_onboard');
  if (st === 'alighted') return t('transport.status_alighted');
  return t('transport.status_not_boarded');
};
const manifestCardClass = (st: string) => {
  if (st === 'onboard') return 'border-success-line bg-success-soft/40';
  if (st === 'alighted') return 'border-line bg-surface-2/60';
  return 'border-line bg-surface';
};

async function loadManifest() {
  try {
    live.value = await fetchManifest();
  } catch (err) {
    console.error('Error fetching live manifest:', err);
  }
}

async function loadCounts() {
  try {
    const [v, r] = await Promise.all([fetchVehicles(), fetchRoutes()]);
    vehicleCount.value = v.length;
    routeCount.value = r.length;
  } catch (err) {
    console.error('Error fetching transport counts:', err);
  }
}

let pollTimer: ReturnType<typeof setInterval> | null = null;
onMounted(() => {
  loadCounts();
  loadManifest();
  pollTimer = setInterval(() => { if (!document.hidden) loadManifest(); }, TRANSPORT_POLL_MS);
});
onUnmounted(() => { if (pollTimer) clearInterval(pollTimer); });
</script>
