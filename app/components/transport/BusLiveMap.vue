<template>
  <div class="flex flex-col gap-3">
    <!-- Map Header with Live Status & Controls -->
    <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-900 text-white shadow-sm border border-slate-800">
      <div class="flex items-center gap-3">
        <div class="relative flex items-center justify-center w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
          <span class="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900 animate-ping" />
        </div>
        <div>
          <h3 class="text-sm font-bold flex items-center gap-2">
            <span>{{ $t('bus_map.live_tracking') }}</span>
            <span class="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              ● {{ isLive ? $t('bus_map.active') : $t('bus_map.standby') }}
            </span>
          </h3>
          <p class="text-xs text-slate-400">
            {{ vehicle?.plateNumber }} ({{ vehicle?.driverName }}) ·
            <span v-if="currentGps">
              {{ $t('bus_map.speed') }}: {{ Math.round(currentGps.speed || 0) }} km/h
            </span>
            <span v-else>{{ $t('bus_map.waiting_gps') }}</span>
          </p>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1.5 transition-colors"
          @click="centerOnBus"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {{ $t('bus_map.recenter') }}
        </button>

      </div>
    </div>

    <!-- Map Canvas Container -->
    <div class="relative w-full h-[400px] md:h-[480px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-inner">
      <div id="bus-leaflet-map" ref="mapContainer" class="w-full h-full z-10" />

      <!-- Map Loading / Fallback overlay -->
      <div v-if="mapLoading" class="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center z-20">
        <LoadingSpinner />
        <p class="mt-2 text-xs text-slate-500">{{ $t('bus_map.loading_map') }}</p>
      </div>

      <!-- Quick Legend Overlay -->
      <div class="absolute bottom-3 left-3 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 text-[11px] shadow-sm flex items-center gap-3">
        <div class="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <span class="w-3 h-3 rounded-full bg-amber-500 flex items-center justify-center text-[8px] text-white font-bold" />
          <span>{{ $t('bus_map.school_bus') }}</span>
        </div>
        <div class="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <span class="w-2.5 h-2.5 rounded-full bg-teal-700" />
          <span>{{ $t('bus_map.bus_stops') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import type { Socket } from 'socket.io-client';
import { createApiSocket } from '../../infrastructure/websocket/socketClient';
import { escapeHtml } from '../../utils/escapeHtml';
import { loadLeaflet, MAP_FALLBACK_CENTER, pinnedStops, stopIcon } from '../../utils/leaflet';

const { t, locale } = useI18n();

interface Props {
  routeId?: number;
  vehicle?: any;
  stops?: any[];
}

const props = defineProps<Props>();
const mapContainer = ref<HTMLElement | null>(null);
const mapLoading = ref(true);
const isLive = ref(true);

// The bus's last known position; null until the bus has reported one.
const currentGps = ref<{ latitude: number; longitude: number; speed?: number; heading?: number } | null>(
  props.vehicle?.currentLat != null && props.vehicle?.currentLng != null
    ? { latitude: props.vehicle.currentLat, longitude: props.vehicle.currentLng, speed: props.vehicle.speed ?? 0, heading: props.vehicle.heading ?? 0 }
    : null,
);

let L: any = null;
let mapInstance: any = null;
let busMarker: any = null;
let socketInstance: Socket | null = null;

function busIcon() {
  return L.divIcon({
    className: 'bus-pulse-marker',
    html: `<div style="width:36px;height:36px;border-radius:50%;background:#f59e0b;border:3px solid #fff;box-shadow:0 4px 12px rgba(245,158,11,.45);display:flex;align-items:center;justify-content:center;color:#fff;transform:rotate(${currentGps.value?.heading || 0}deg);transition:transform .3s ease">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7h8M5 3h14a1 1 0 011 1v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a1 1 0 011-1zM4 12h16M7.5 15.5h.01M16.5 15.5h.01M6 19v2M18 19v2"/></svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

const stopLabel = (s: any) => (locale.value === 'lo' ? s.nameLo || s.nameEn : s.nameEn || s.nameLo) || '';

async function initMap() {
  try {
    L = await loadLeaflet();
    if (!mapContainer.value) return;
    mapInstance = L.map(mapContainer.value, { zoomControl: true, attributionControl: false }).setView(MAP_FALLBACK_CENTER, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapInstance);

    // Only the stops pinned in the route form are drawn: no made-up places.
    const pinned = pinnedStops(props.stops);
    const path: [number, number][] = pinned.map(({ stop }) => [stop.lat as number, stop.lng as number]);
    for (const { stop, order } of pinned) {
      L.marker([stop.lat, stop.lng], { icon: stopIcon(L, order) })
        .bindPopup(`<b>${order}. ${escapeHtml(stopLabel(stop))}</b>${stop.time ? `<br>${escapeHtml(stop.time)}` : ''}`)
        .addTo(mapInstance);
    }
    if (path.length > 1) {
      L.polyline(path, { color: '#0f766e', weight: 4, opacity: 0.7, dashArray: '8, 8' }).addTo(mapInstance);
    }

    if (currentGps.value) placeBus(currentGps.value.latitude, currentGps.value.longitude);

    const bounds = [...path, ...(currentGps.value ? [[currentGps.value.latitude, currentGps.value.longitude] as [number, number]] : [])];
    if (bounds.length) mapInstance.fitBounds(L.latLngBounds(bounds).pad(0.2), { maxZoom: 16 });
  } catch (err) {
    console.error('Failed to init Leaflet map:', err);
  } finally {
    mapLoading.value = false;
  }
}

function placeBus(lat: number, lng: number) {
  if (!mapInstance) return;
  if (!busMarker) {
    busMarker = L.marker([lat, lng], { icon: busIcon() }).addTo(mapInstance);
    busMarker.bindPopup(`<b>${escapeHtml(props.vehicle?.plateNumber || t('transport.map_school_bus'))}</b><br>${escapeHtml(props.vehicle?.driverName || '')}`);
  } else {
    busMarker.setLatLng([lat, lng]);
    busMarker.setIcon(busIcon());
  }
}

function updateBusLocation(lat: number, lng: number, speed?: number, heading?: number) {
  currentGps.value = {
    latitude: lat,
    longitude: lng,
    speed: speed ?? currentGps.value?.speed,
    heading: heading ?? currentGps.value?.heading,
  };
  placeBus(lat, lng);
}

function centerOnBus() {
  if (mapInstance && currentGps.value) {
    mapInstance.setView([currentGps.value.latitude, currentGps.value.longitude], 15, { animate: true });
  }
}

function setupSocket() {
  socketInstance = createApiSocket();
  socketInstance.on('connect', () => {
    if (props.routeId) socketInstance?.emit('join:bus', props.routeId);
  });
  socketInstance.on('bus:location-update', (loc: any) => {
    if (loc.vehicleId === props.vehicle?.vehicleId || loc.routeId === props.routeId) {
      updateBusLocation(loc.latitude, loc.longitude, loc.speed, loc.heading);
    }
  });
}

onMounted(async () => {
  await initMap();
  setupSocket();
});

onBeforeUnmount(() => {
  if (socketInstance) {
    if (props.routeId) socketInstance.emit('leave:bus', props.routeId);
    socketInstance.disconnect();
  }
  if (mapInstance) mapInstance.remove();
});
</script>

<style>
/* Leaflet custom styles */
.leaflet-container {
  font-family: inherit;
}
.leaflet-popup-content-wrapper {
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  padding: 4px;
}
</style>
