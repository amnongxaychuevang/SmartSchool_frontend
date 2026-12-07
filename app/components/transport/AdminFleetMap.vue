<template>
  <div class="flex flex-col gap-4 h-full">
    <!-- Map Control Bar -->
    <div class="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-warning-soft text-warning flex items-center justify-center shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-bold text-ink">
              {{ $t('transport.fleet_map_title') }}
            </h3>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-success-soft text-success border border-success-line">
              <span class="w-1.5 h-1.5 rounded-full bg-success animate-ping" />
              {{ activeVehiclesCount }} {{ $t('transport.buses_active') }}
            </span>
          </div>
          <p class="text-xs text-ink-muted">
            {{ $t('transport.fleet_map_subtitle') }}
          </p>
        </div>
      </div>

      <!-- Action Controls -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn-secondary inline-flex items-center gap-1.5"
          @click="fitAllBuses"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
          {{ $t('transport.fit_bounds') }}
        </button>
        <slot name="actions" />
      </div>
    </div>

    <!-- Map & Fleet Sidebar Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:flex-1 lg:min-h-0">
      <!-- Main Map (3 cols on lg) -->
      <div class="lg:col-span-3 relative w-full h-[65vh] min-h-[360px] lg:h-full rounded-2xl overflow-hidden border border-line bg-surface-2">
        <div id="admin-fleet-map" ref="mapContainer" class="w-full h-full z-10" />

        <!-- Map Loading Overlay -->
        <div v-if="loading" class="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center z-20">
          <LoadingSpinner />
          <p class="mt-2 text-xs text-slate-500">{{ $t('transport.loading_fleet') }}</p>
        </div>

        <!-- Legend Overlay -->
        <div class="absolute bottom-3 left-3 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs shadow-sm flex items-center gap-3">
          <div class="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span class="w-3.5 h-3.5 rounded-full bg-amber-500 flex items-center justify-center text-[9px] text-white font-bold" />
            <span>{{ $t('transport.legend_active_bus') }}</span>
          </div>
          <div class="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span class="w-2.5 h-2.5 rounded-full bg-teal-700" />
            <span>{{ $t('transport.legend_route') }}</span>
          </div>
        </div>
      </div>

      <!-- Fleet Bus List (1 col on lg) -->
      <div class="panel p-4 flex flex-col gap-3 max-h-[60vh] lg:max-h-none lg:h-full overflow-y-auto">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ $t('transport.fleet_list') }} ({{ fleet.length }})
          </h4>
          <span class="text-[11px] text-teal-600 dark:text-teal-400 font-medium">Live GPS</span>
        </div>

        <EmptyState v-if="!fleet.length && !loading" :title="$t('transport.no_vehicles')" size="sm" />

        <div
          v-for="bus in fleet"
          :key="bus.vehicleId"
          class="p-3 rounded-xl border transition-all cursor-pointer hover:border-teal-400 dark:hover:border-teal-600 group"
          :class="selectedVehicleId === bus.vehicleId ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'"
          @click="focusBus(bus)"
        >
          <div class="flex items-start justify-between gap-2 mb-1.5">
            <div class="flex items-center gap-2">
              <span class="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center text-sm font-bold">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7h8M5 3h14a1 1 0 011 1v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a1 1 0 011-1zM4 12h16M7.5 15.5h.01M16.5 15.5h.01M6 19v2M18 19v2" /></svg>
              </span>
              <div>
                <p class="font-bold text-xs text-slate-800 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                  {{ bus.plateNumber }}
                </p>
                <p class="text-[10px] text-slate-400">{{ bus.model || $t('transport.map_school_bus') }}</p>
              </div>
            </div>
            <span
              class="px-1.5 py-0.5 text-[9px] font-bold rounded-full uppercase"
              :class="(bus.speed && bus.speed > 0) ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'"
            >
              {{ (bus.speed && bus.speed > 0) ? `${Math.round(bus.speed)} km/h` : $t('transport.parked') }}
            </span>
          </div>

          <div class="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
            <p class="flex items-center gap-1.5">
              <span class="truncate">{{ bus.driverName || '—' }}</span>
              <span v-if="bus.driverPhone" class="text-[10px] text-slate-400">({{ bus.driverPhone }})</span>
            </p>
            <p v-if="bus.routes?.length" class="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 text-[10px]">
              <span class="truncate">{{ locale === 'lo' ? (bus.routes[0].routeNameLo || bus.routes[0].routeNameEn) : (bus.routes[0].routeNameEn || bus.routes[0].routeNameLo) }}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { escapeHtml } from '../../utils/escapeHtml';
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import type { Socket } from 'socket.io-client';
import { createApiSocket } from '../../infrastructure/websocket/socketClient';
import LoadingSpinner from '../LoadingSpinner.vue';
import { useApiClient } from '../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../infrastructure/api/endpoints';
import { loadLeaflet, MAP_FALLBACK_CENTER, pinnedStops, stopIcon } from '../../utils/leaflet';

const { t, locale } = useI18n();
const apiClient = useApiClient();

const mapContainer = ref<HTMLElement | null>(null);
const loading = ref(true);
const selectedVehicleId = ref<number | null>(null);

const fleet = ref<any[]>([]);

let mapInstance: any = null;
const markersMap = new Map<number, any>();
let socketInstance: Socket | null = null;

const activeVehiclesCount = computed(() => {
  return fleet.value.filter(v => v.currentLat && v.currentLng).length;
});

async function fetchFleet() {
  try {
    // The API answers { data: { fleet: [...] } }.
    const res = await apiClient<any>(API_ENDPOINTS.bus.fleetLocations);
    const data = res?.data?.fleet ?? [];
    fleet.value = Array.isArray(data) ? data : [];
    renderRoutes();
    renderFleetMarkers();
    fitAll();
  } catch (err) {
    console.error('Failed to load fleet locations:', err);
  }
}

async function initMap() {
  try {
    const L = await loadLeaflet();
    if (!mapContainer.value) return;

    mapInstance = L.map(mapContainer.value, {
      zoomControl: true,
      attributionControl: false,
    }).setView(MAP_FALLBACK_CENTER, 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(mapInstance);

    await fetchFleet();
  } catch (e) {
    console.error('Failed to init admin fleet map:', e);
  } finally {
    loading.value = false;
  }
}

function createBusIcon(L: any, bus: any) {
  return L.divIcon({
    className: 'admin-bus-marker',
    html: `
      <div style="
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
      ">
        <div style="
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #f59e0b;
          border: 3px solid #ffffff;
          box-shadow: 0 4px 12px rgba(245, 158, 11, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          color: #ffffff;
          transform: rotate(${bus.heading || 0}deg);
          transition: transform 0.3s ease;
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7h8M5 3h14a1 1 0 011 1v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a1 1 0 011-1zM4 12h16M7.5 15.5h.01M16.5 15.5h.01M6 19v2M18 19v2"/></svg>
        </div>
        <div style="
          margin-top: 2px;
          padding: 1px 6px;
          border-radius: 8px;
          background: rgba(15, 23, 42, 0.88);
          color: #ffffff;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
          border: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 0 2px 6px rgba(0,0,0,0.25);
        ">
          ${bus.plateNumber || 'Bus'}
        </div>
      </div>
    `,
    iconSize: [40, 56],
    iconAnchor: [20, 28],
  });
}

function renderFleetMarkers() {
  if (!mapInstance || !(window as any).L) return;
  const L = (window as any).L;

  fleet.value.forEach((bus) => {
    // A bus is drawn only where it has reported itself; without GPS it stays in the list only.
    if (bus.currentLat == null || bus.currentLng == null) return;
    const lat = bus.currentLat;
    const lng = bus.currentLng;

    let marker = markersMap.get(bus.vehicleId);
    if (!marker) {
      marker = L.marker([lat, lng], {
        icon: createBusIcon(L, bus),
      }).addTo(mapInstance);

      const routeName = bus.routes?.[0]
        ? (locale.value === 'lo' ? (bus.routes[0].routeNameLo || bus.routes[0].routeNameEn) : (bus.routes[0].routeNameEn || bus.routes[0].routeNameLo))
        : t('transport.map_general_route');

      marker.bindPopup(`
        <div style="min-width: 180px; font-family: inherit; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
            <strong style="font-size: 13px; color: #0f172a;">${escapeHtml(bus.plateNumber)}</strong>
            <span style="font-size: 10px; font-weight: bold; padding: 2px 6px; border-radius: 999px; background: #e0f2fe; color: #0369a1;">
              ${escapeHtml(bus.model || t('transport.map_school_bus'))}
            </span>
          </div>
          <p style="font-size: 11px; margin: 2px 0; color: #475569;">
            <b>${t('transport.map_driver')}:</b> ${escapeHtml(bus.driverName || '—')}
          </p>
          <p style="font-size: 11px; margin: 2px 0; color: #475569;">
            <b>${t('transport.map_phone')}:</b> <a href="tel:${escapeHtml(bus.driverPhone)}" style="color: #0d9488;">${escapeHtml(bus.driverPhone || '—')}</a>
          </p>
          <p style="font-size: 11px; margin: 2px 0; color: #475569;">
            <b>${t('transport.map_route')}:</b> ${escapeHtml(routeName)}
          </p>
          <p style="font-size: 11px; margin: 4px 0 0; color: #059669; font-weight: 600;">
            ${t('transport.map_speed')}: ${Math.round(bus.speed || 0)} km/h
          </p>
        </div>
      `);

      marker.on('click', () => {
        selectedVehicleId.value = bus.vehicleId;
      });

      markersMap.set(bus.vehicleId, marker);
    } else {
      marker.setLatLng([lat, lng]);
      marker.setIcon(createBusIcon(L, bus));
    }
  });
}

// Each route's pinned stops, joined in travel order.
let routeLayer: any = null;
function renderRoutes() {
  if (!mapInstance || !(window as any).L) return;
  const L = (window as any).L;
  if (routeLayer) routeLayer.clearLayers();
  else routeLayer = L.layerGroup().addTo(mapInstance);
  const seen = new Set<number>();
  for (const bus of fleet.value) {
    for (const route of bus.routes ?? []) {
      if (seen.has(route.routeId)) continue;
      seen.add(route.routeId);
      const routeName = locale.value === 'lo' ? (route.routeNameLo || route.routeNameEn) : (route.routeNameEn || route.routeNameLo);
      const pinned = pinnedStops(route.stops);
      for (const { stop, order } of pinned) {
        const name = locale.value === 'lo' ? (stop.nameLo || stop.nameEn) : (stop.nameEn || stop.nameLo);
        L.marker([stop.lat, stop.lng], { icon: stopIcon(L, order) })
          .bindPopup(`<b>${order}. ${escapeHtml(name || '')}</b>${stop.time ? ` · ${escapeHtml(stop.time)}` : ''}<br>${escapeHtml(routeName || '')}`)
          .addTo(routeLayer);
      }
      if (pinned.length > 1) {
        L.polyline(pinned.map(({ stop }) => [stop.lat, stop.lng]), { color: '#0f766e', weight: 4, opacity: 0.6, dashArray: '8, 8' }).addTo(routeLayer);
      }
    }
  }
}

/** Fits the view to every bus with a position and every pinned stop. */
function fitAll() {
  if (!mapInstance || !(window as any).L) return;
  const L = (window as any).L;
  const points: [number, number][] = [];
  markersMap.forEach((m) => { const p = m.getLatLng(); points.push([p.lat, p.lng]); });
  for (const bus of fleet.value) for (const r of bus.routes ?? []) for (const { stop } of pinnedStops(r.stops)) points.push([stop.lat as number, stop.lng as number]);
  if (points.length) mapInstance.fitBounds(L.latLngBounds(points).pad(0.15), { maxZoom: 16 });
}

function focusBus(bus: any) {
  selectedVehicleId.value = bus.vehicleId;
  const marker = markersMap.get(bus.vehicleId);
  if (marker && mapInstance) {
    const latLng = marker.getLatLng();
    mapInstance.flyTo(latLng, 16, { duration: 1 });
    marker.openPopup();
  }
}

function fitAllBuses() {
  fitAll();
}

function initSocket() {
  try {
    socketInstance = createApiSocket({
      transports: ['websocket', 'polling'],
    });

    socketInstance.on('bus:location-update', (data: any) => {
      const idx = fleet.value.findIndex(v => v.vehicleId === data.vehicleId);
      if (idx !== -1) {
        fleet.value[idx].currentLat = data.latitude;
        fleet.value[idx].currentLng = data.longitude;
        fleet.value[idx].speed = data.speed;
        fleet.value[idx].heading = data.heading;
        fleet.value[idx].lastGpsUpdate = data.timestamp;

        const marker = markersMap.get(data.vehicleId);
        if (marker && (window as any).L) {
          const L = (window as any).L;
          marker.setLatLng([data.latitude, data.longitude]);
          marker.setIcon(createBusIcon(L, fleet.value[idx]));
        } else {
          // First position from this bus: give it its marker.
          renderFleetMarkers();
        }
      } else {
        fetchFleet();
      }
    });
  } catch (err) {
    console.error('Socket connection error on admin fleet map:', err);
  }
}

// The map follows its box: the page fills the screen, so a window resize changes its size.
let resizeObserver: ResizeObserver | null = null;
onMounted(() => {
  initMap();
  initSocket();
  if (mapContainer.value) {
    resizeObserver = new ResizeObserver(() => mapInstance?.invalidateSize());
    resizeObserver.observe(mapContainer.value);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  if (socketInstance) socketInstance.disconnect();
  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }
});
</script>

<style scoped>
:deep(.leaflet-popup-content-wrapper) {
  border-radius: 14px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  padding: 2px;
}
:deep(.leaflet-popup-content) {
  margin: 10px 12px;
  line-height: 1.4;
}
</style>
