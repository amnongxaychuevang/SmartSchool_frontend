<template>
  <!-- Pins the route's stops: click the map to place the selected stop; drag a pin to move it. -->
  <div class="flex flex-col gap-1.5">
    <div ref="mapEl" class="w-full h-64 rounded-lg border border-line overflow-hidden bg-surface-2 z-0" />
    <p class="text-xs text-ink-muted">
      {{ activeIndex !== null && stops[activeIndex] ? $t('transport.pin_hint_active', { n: activeIndex + 1 }) : $t('transport.pin_hint') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { loadLeaflet, MAP_FALLBACK_CENTER, stopIcon, type MapStop } from '../../utils/leaflet';

const props = defineProps<{ stops: MapStop[]; activeIndex: number | null }>();
const emit = defineEmits<{ pick: [index: number, lat: number, lng: number] }>();

const mapEl = ref<HTMLElement | null>(null);
let L: any = null;
let map: any = null;
let layer: any = null;

// Six decimals is ~10 cm: plenty for a bus stop, and keeps the saved JSON short.
const round = (n: number) => Math.round(n * 1e6) / 1e6;

function draw(fit = false) {
  if (!map) return;
  layer.clearLayers();
  const path: [number, number][] = [];
  props.stops.forEach((s, i) => {
    if (typeof s.lat !== 'number' || typeof s.lng !== 'number') return;
    path.push([s.lat, s.lng]);
    const marker = L.marker([s.lat, s.lng], { icon: stopIcon(L, i + 1, i === props.activeIndex), draggable: true });
    marker.bindTooltip(`${i + 1}. ${s.nameLo || s.nameEn || ''}`);
    marker.on('dragend', () => {
      const p = marker.getLatLng();
      emit('pick', i, round(p.lat), round(p.lng));
    });
    marker.addTo(layer);
  });
  if (path.length > 1) L.polyline(path, { color: '#0f766e', weight: 3, opacity: 0.7, dashArray: '6 6' }).addTo(layer);
  if (fit && path.length) map.fitBounds(L.latLngBounds(path).pad(0.3), { maxZoom: 16 });
}

onMounted(async () => {
  L = await loadLeaflet();
  if (!mapEl.value) return;
  map = L.map(mapEl.value, { attributionControl: false }).setView(MAP_FALLBACK_CENTER, 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
  layer = L.layerGroup().addTo(map);
  map.on('click', (e: any) => {
    if (props.activeIndex === null || !props.stops[props.activeIndex]) return;
    emit('pick', props.activeIndex, round(e.latlng.lat), round(e.latlng.lng));
  });
  // The modal animates open; measure the map once it has its final size.
  setTimeout(() => { map?.invalidateSize(); draw(true); }, 200);
});

watch(() => [props.stops.map((s) => `${s.lat},${s.lng},${s.nameLo}`).join('|'), props.activeIndex], () => draw());

onBeforeUnmount(() => {
  map?.remove();
  map = null;
});
</script>
