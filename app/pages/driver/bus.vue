<template>
  <div class="app-shell min-h-screen bg-canvas text-ink flex flex-col font-sans select-none">
    <!-- Top Navigation Bar -->
    <header class="bg-surface border-b border-line px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] flex items-center justify-between gap-4 sticky top-0 z-30 shadow-sm">
      <div class="flex items-center gap-3">
        <BackButton v-if="!driverOnly" to="/admin/transport" />
        <img
          src="/logo.png"
          alt="EduSmart Logo"
          class="w-10 h-10 rounded-xl bg-surface-2 border border-line p-0.5 object-contain shrink-0"
        >
        <div>
          <h1 class="text-base sm:text-lg font-bold text-ink flex items-center gap-2">
            <span>{{ $t('driver_console.title') }}</span>
            <span v-if="isRunActive" class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {{ $t('driver_console.broadcasting') }}
            </span>
          </h1>
          <p class="text-xs text-ink-muted">{{ activeVehiclePlate || $t('driver_console.select_vehicle_prompt') }}</p>
        </div>
      </div>

      <!-- Controls: Clock, Sound, Fullscreen -->
      <div class="flex items-center gap-2 sm:gap-3">
        <div class="hidden sm:flex flex-col text-right">
          <span class="text-sm font-bold text-ink tnum">{{ currentTime }}</span>
          <span class="text-[11px] text-ink-muted tnum">{{ currentDate }}</span>
        </div>

        <button
          type="button"
          class="btn-secondary !p-2"
          :class="soundEnabled ? 'text-primary' : 'text-ink-subtle'"
          :title="soundEnabled ? $t('driver_console.mute') : $t('driver_console.unmute')"
          :aria-label="soundEnabled ? $t('driver_console.mute') : $t('driver_console.unmute')"
          @click="soundEnabled = !soundEnabled"
        >
          <svg v-if="soundEnabled" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        </button>

        <button
          type="button"
          class="btn-secondary !p-2"
          :title="$t('driver_console.fullscreen')"
          :aria-label="$t('driver_console.fullscreen')"
          @click="toggleFullscreen"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0 0l-5-5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>

        <!-- A driver signs out here (they have no other portal pages) -->
        <button
          v-if="driverOnly"
          type="button"
          class="btn-secondary !p-2 text-danger"
          :title="$t('nav.logout')"
          :aria-label="$t('nav.logout')"
          @click="logout"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>
    </header>

    <p v-if="isRunActive && !wakeLockOn" class="mx-4 sm:mx-6 mt-3 rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-sm text-warning">
      {{ $t('driver_console.keep_screen_on') }}
    </p>

    <!-- Main Console Body -->
    <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left Column: Run Setup, Scanner & Telemetry (5 cols) -->
      <div class="lg:col-span-5 flex flex-col gap-5">
        <!-- Run Configuration Card -->
        <section class="panel p-5">
          <div class="flex items-center justify-between gap-2 mb-4">
            <h2 class="text-sm font-bold text-ink">{{ $t('driver_console.run_settings') }}</h2>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              :class="isRunActive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' : 'bg-surface-2 text-ink-muted border border-line'"
            >
              {{ isRunActive ? $t('driver_console.status_on_road') : $t('driver_console.status_idle') }}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
            <FormField v-slot="{ id }" :label="$t('driver_console.vehicle')">
              <AppSelect :id="id" v-model="selectedVehicleId" :disabled="isRunActive">
                <option :value="null">{{ $t('driver_console.choose_vehicle') }}</option>
                <option v-for="v in vehicles" :key="v.vehicleId" :value="v.vehicleId">
                  {{ v.plateNumber }} ({{ v.model || 'Bus' }})
                </option>
              </AppSelect>
            </FormField>

            <FormField v-slot="{ id }" :label="$t('driver_console.route')">
              <AppSelect :id="id" v-model="selectedRouteId" :disabled="isRunActive" @change="loadStudents">
                <option :value="null">{{ $t('driver_console.choose_route') }}</option>
                <option v-for="r in routes" :key="r.routeId" :value="r.routeId">
                  {{ pick(r.routeNameLo, r.routeNameEn) }}
                </option>
              </AppSelect>
            </FormField>
          </div>

          <!-- Direction Toggle -->
          <div class="mb-5">
            <label class="field-label mb-1.5">{{ $t('driver_console.direction') }}</label>
            <div class="grid grid-cols-2 gap-1.5 p-1 bg-surface-2 rounded border border-line">
              <button
                type="button"
                class="py-2 px-3 rounded text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                :class="direction === 'to_school' ? 'bg-primary text-white shadow-sm' : 'text-ink-muted hover:text-ink'"
                :disabled="isRunActive"
                @click="direction = 'to_school'"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span>{{ $t('driver_console.to_school') }}</span>
              </button>
              <button
                type="button"
                class="py-2 px-3 rounded text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                :class="direction === 'to_home' ? 'bg-primary text-white shadow-sm' : 'text-ink-muted hover:text-ink'"
                :disabled="isRunActive"
                @click="direction = 'to_home'"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>{{ $t('driver_console.to_home') }}</span>
              </button>
            </div>
          </div>

          <!-- Start / End Run Button -->
          <div class="flex items-center gap-3">
            <button
              v-if="!isRunActive"
              type="button"
              class="btn-primary flex-1 py-2.5"
              :disabled="!selectedVehicleId || !selectedRouteId"
              @click="startTrip"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{{ $t('driver_console.start_run_btn') }}</span>
            </button>

            <button
              v-else
              type="button"
              class="btn-danger flex-1 py-2.5"
              @click="endTrip"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
              <span>{{ $t('driver_console.end_run_btn') }}</span>
            </button>
          </div>
        </section>

        <!-- Live GPS & Telemetry Card -->
        <section class="panel p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-xs font-bold text-ink flex items-center gap-2">
              <span class="w-2 h-2 rounded-full" :class="isBroadcasting ? 'bg-success animate-pulse' : 'bg-ink-subtle'" />
              <span>{{ $t('driver_console.gps_telemetry') }}</span>
            </h3>
          </div>

          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="bg-surface-2/60 rounded-lg p-3 border border-line">
              <p class="text-[11px] text-ink-muted">{{ $t('driver_console.speed') }}</p>
              <p class="text-xl font-bold text-primary tnum mt-0.5">{{ Math.round(currentSpeed) }} <span class="text-xs font-normal text-ink-muted">km/h</span></p>
            </div>
            <div class="bg-surface-2/60 rounded-lg p-3 border border-line">
              <p class="text-[11px] text-ink-muted uppercase">Latitude</p>
              <p class="text-xs font-bold text-ink tnum truncate mt-1.5">{{ currentLat.toFixed(5) }}</p>
            </div>
            <div class="bg-surface-2/60 rounded-lg p-3 border border-line">
              <p class="text-[11px] text-ink-muted uppercase">Longitude</p>
              <p class="text-xs font-bold text-ink tnum truncate mt-1.5">{{ currentLng.toFixed(5) }}</p>
            </div>
          </div>
          <p v-if="gpsError" role="alert" class="text-xs text-danger mt-2.5 text-center">{{ gpsError }}</p>
          <p v-else class="text-[11px] text-ink-muted mt-2.5 text-center">
            {{ isRunActive ? $t('driver_console.broadcasting_hint') : $t('driver_console.start_to_broadcast') }}
          </p>
        </section>

        <!-- RFID Quick Card Tap Input -->
        <section class="panel p-5">
          <div class="flex items-center justify-between mb-2">
            <label for="rfid-input" class="text-xs font-bold text-ink flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-primary shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <span>{{ $t('driver_console.rfid_scan_input') }}</span>
            </label>
            <span class="text-[11px] text-primary font-medium">{{ $t('driver_console.auto_focused') }}</span>
          </div>

          <form class="flex gap-2" @submit.prevent="handleCardSubmit">
            <input
              id="rfid-input"
              ref="cardInputRef"
              v-model.trim="cardInput"
              type="text"
              autocomplete="off"
              :placeholder="$t('driver_console.scan_placeholder')"
              class="input-field flex-1"
              @keydown="onCardKey"
              @blur="refocusInput"
            >
            <button
              type="submit"
              class="btn-primary shrink-0"
              :disabled="!cardInput"
            >
              <span>{{ $t('driver_console.scan_btn') }}</span>
            </button>
          </form>

          <!-- Last Scan Result Banner -->
          <transition name="pop">
            <div
              v-if="lastScan"
              :key="lastScan.key"
              :role="lastScan.success ? 'status' : 'alert'"
              class="mt-3 p-3 rounded-lg border flex items-center gap-3"
              :class="!lastScan.success ? 'bg-danger-soft border-danger-line text-danger' : lastScan.offRoute ? 'bg-warning-soft border-warning-line text-warning' : 'bg-success-soft border-success-line text-success'"
            >
              <!-- The student's photo, so the driver can check it is the right child -->
              <PersonAvatar v-if="lastScan.success" :name="lastScan.name" :photo-url="lastScan.photoUrl" size="lg" />
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18.5h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z" />
              </svg>
              <div class="min-w-0 flex-1">
                <p class="text-base font-bold leading-tight text-ink">{{ lastScan.name }}</p>
                <p v-if="lastScan.code" class="text-xs text-ink-muted font-mono tnum">{{ lastScan.code }}</p>
                <p class="text-sm font-semibold mt-0.5">{{ lastScan.message }}</p>
                <p v-if="lastScan.offRoute" class="text-xs font-semibold mt-0.5">{{ $t('driver_console.off_route_warning') }}</p>
              </div>
              <span class="text-xs tnum shrink-0">{{ lastScan.time }}</span>
            </div>
          </transition>
        </section>
      </div>

      <!-- Right Column: Passenger Manifest & Quick Boarding List (7 cols) -->
      <div class="lg:col-span-7 flex flex-col gap-5">
        <!-- Live Passenger Counts Bar -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="panel p-4 flex flex-col justify-between">
            <span class="text-xs font-semibold text-ink-muted">{{ $t('driver_console.total_assigned') }}</span>
            <span class="text-2xl font-bold text-ink tnum mt-1">{{ students.length }}</span>
          </div>
          <div class="panel p-4 flex flex-col justify-between">
            <span class="text-xs font-semibold text-success">{{ $t('driver_console.on_board') }}</span>
            <span class="text-2xl font-bold text-success tnum mt-1">{{ onBoardCount }}</span>
          </div>
          <div class="panel p-4 flex flex-col justify-between">
            <span class="text-xs font-semibold text-primary">{{ $t('driver_console.alighted') }}</span>
            <span class="text-2xl font-bold text-primary tnum mt-1">{{ alightedCount }}</span>
          </div>
          <div class="panel p-4 flex flex-col justify-between">
            <span class="text-xs font-semibold text-warning">{{ $t('driver_console.pending') }}</span>
            <span class="text-2xl font-bold text-warning tnum mt-1">{{ pendingCount }}</span>
          </div>
        </div>

        <!-- Passenger Manifest Table / Cards -->
        <section class="panel p-5 flex-1 flex flex-col min-h-[460px]">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 class="text-base font-bold text-ink">{{ $t('driver_console.passenger_manifest') }}</h2>
              <p class="text-xs text-ink-muted">{{ activeRouteName || $t('driver_console.choose_route_hint') }}</p>
            </div>

            <SearchInput
              v-model="searchQuery"
              class="w-full sm:w-64"
              :placeholder="$t('driver_console.search_student')"
            />
          </div>

          <!-- Student List -->
          <div class="flex-1 overflow-y-auto space-y-2.5 max-h-[500px] pr-1">
            <LoadingSpinner v-if="loading" />

            <EmptyState v-else-if="!filteredStudents.length" icon="bus" :title="$t('driver_console.no_students_assigned')" />

            <div
              v-for="s in filteredStudents"
              :key="s.studentId"
              class="bg-surface-2/50 border border-line hover:border-line-strong rounded-lg p-3 flex items-center justify-between gap-3 transition-colors"
            >
              <!-- Avatar & Details -->
              <div class="flex items-center gap-3 min-w-0">
                <PersonAvatar :name="pick(s.fullNameLo, s.fullNameEn)" :photo-url="s.photoUrl" size="md" />

                <div class="min-w-0">
                  <p class="text-sm font-bold text-ink truncate">
                    {{ pick(s.fullNameLo, s.fullNameEn) }}
                    <span v-if="s.offRoute" class="badge-warning ml-1 align-middle">{{ $t('driver_console.off_route') }}</span>
                  </p>
                  <p class="text-xs text-ink-muted truncate">
                    <span class="tnum font-medium">{{ s.studentCode }}</span>
                    <span v-if="s.className"> · {{ s.className }}</span>
                    <span v-if="s.stop"> · {{ s.stop }}</span>
                  </p>
                </div>
              </div>

              <!-- Status & Quick Action Buttons -->
              <div class="flex items-center gap-2 shrink-0">
                <span
                  class="min-h-8 inline-flex items-center px-2.5"
                  :class="s.status === 'boarded' ? 'badge-success' : s.status === 'alighted' ? 'badge-info' : 'badge-neutral'"
                >
                  {{ s.status === 'boarded' ? $t('driver_console.on_bus') : s.status === 'alighted' ? $t('driver_console.alighted_tag') : $t('driver_console.waiting') }}
                </span>

                <!-- Manual Tap buttons for driver if card forgotten -->
                <button
                  type="button"
                  class="btn-primary !min-h-8 px-2.5 text-xs"
                  :title="$t('driver_console.board_btn')"
                  @click="manualScan(s, 'board')"
                >
                  {{ $t('driver_console.board_btn') }}
                </button>
                <button
                  type="button"
                  class="btn-secondary !min-h-8 px-2.5 text-xs"
                  :title="$t('driver_console.alight_btn')"
                  @click="manualScan(s, 'alight')"
                >
                  {{ $t('driver_console.alight_btn') }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
    <InstallAppBanner :with-bottom-nav="false" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { useApiClient } from '../../infrastructure/api/apiClient';
import { API_ENDPOINTS as endpoints } from '../../infrastructure/api/endpoints';
import { applyScannerKey } from '../../utils/scannerKeys';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../application/stores/auth';
import { isDriverOnly } from '../../components/layout/adminNav';
import InstallAppBanner from '../../components/InstallAppBanner.vue';

definePageMeta({ layout: 'default' });

const { t, locale } = useI18n();
useHead({ title: () => t('driver_console.title') });
const api = useApiClient();

interface Vehicle {
  vehicleId: number;
  plateNumber: string;
  model?: string;
  capacity?: number;
}

interface BusRoute {
  routeId: number;
  routeNameEn: string;
  routeNameLo: string;
  vehicleId?: number;
}

interface StudentItem {
  studentId: number;
  studentCode: string;
  fullNameEn: string;
  fullNameLo: string;
  photoUrl?: string;
  className?: string;
  stop?: string;
  cardUid?: string;
  status: 'waiting' | 'boarded' | 'alighted';
  /** Rides another bus but was scanned on this one today. */
  offRoute?: boolean;
}

const vehicles = ref<Vehicle[]>([]);
const routes = ref<BusRoute[]>([]);
const students = ref<StudentItem[]>([]);
const loading = ref(false);

const selectedVehicleId = ref<number | null>(null);
const selectedRouteId = ref<number | null>(null);
const direction = ref<'to_school' | 'to_home'>('to_school');
const isRunActive = ref(false);
const isBroadcasting = ref(false);

const soundEnabled = ref(true);
const cardInput = ref('');
const cardInputRef = ref<HTMLInputElement | null>(null);
const searchQuery = ref('');

// Telemetry & GPS State
const currentLat = ref(17.9757); // Vientiane center default
const currentLng = ref(102.6331);
const currentSpeed = ref(0);
/** Why the phone's position cannot be read (shown to the driver; nothing is sent meanwhile). */
const gpsError = ref('');
let gpsWatchId: number | null = null;

// Clock
const currentTime = ref('');
const currentDate = ref('');
let clockTimer: ReturnType<typeof setTimeout> | null = null;

const lastScan = ref<{
  key: number;
  success: boolean;
  name: string;
  code?: string;
  photoUrl?: string | null;
  message: string;
  logType?: string;
  offRoute?: boolean;
  time: string;
} | null>(null);
const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const pick = (lo?: string | null, en?: string | null) => {
  if (locale.value === 'lo') return lo || en || '';
  return en || lo || '';
};

const activeVehiclePlate = computed(() => {
  return vehicles.value.find((v) => v.vehicleId === selectedVehicleId.value)?.plateNumber || '';
});

const activeRouteName = computed(() => {
  const r = routes.value.find((r) => r.routeId === selectedRouteId.value);
  return r ? pick(r.routeNameLo, r.routeNameEn) : '';
});

const onBoardCount = computed(() => students.value.filter((s) => s.status === 'boarded').length);
const alightedCount = computed(() => students.value.filter((s) => s.status === 'alighted').length);
const pendingCount = computed(() => students.value.filter((s) => s.status === 'waiting').length);

const filteredStudents = computed(() => {
  const q = searchQuery.value.toLowerCase().trim();
  if (!q) return students.value;
  return students.value.filter((s) =>
    s.fullNameEn.toLowerCase().includes(q) ||
    s.fullNameLo.includes(q) ||
    s.studentCode.toLowerCase().includes(q) ||
    (s.stop && s.stop.toLowerCase().includes(q))
  );
});

// Sound synthesizers (Web Audio API)
const playChime = (success: boolean) => {
  if (!soundEnabled.value) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (success) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.15); // G5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(164.81, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch {
    // No audio available: the scan result is still shown.
  }
};

const updateClock = () => {
  const d = new Date();
  currentTime.value = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  currentDate.value = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
};

const refocusInput = () => {
  setTimeout(() => {
    cardInputRef.value?.focus();
  }, 100);
};

const toggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
};

async function loadData() {
  try {
    const [vehRes, routeRes] = await Promise.all([
      api<any>(endpoints.bus.vehicles),
      api<any>(endpoints.bus.routes),
    ]);
    vehicles.value = vehRes.data?.vehicles || [];
    routes.value = routeRes.data?.routes || [];

    if (vehicles.value.length > 0 && !selectedVehicleId.value) {
      selectedVehicleId.value = vehicles.value[0]?.vehicleId ?? null;
    }
    if (routes.value.length > 0 && !selectedRouteId.value) {
      selectedRouteId.value = routes.value[0]?.routeId ?? null;
      await loadStudents();
    }
  } catch (err) {
    console.error('Failed to load bus metadata:', err);
  }
}

async function loadStudents() {
  if (!selectedRouteId.value) return;
  loading.value = true;
  try {
    const res = await api<any>(`${endpoints.bus.students}?routeId=${selectedRouteId.value}`);
    const list = res.data?.students || [];
    students.value = list.map((item: any) => ({
      studentId: item.student?.studentId ?? item.studentId,
      studentCode: item.student?.studentCode ?? item.studentCode ?? '',
      fullNameEn: item.student?.fullNameEn ?? item.fullNameEn ?? '',
      fullNameLo: item.student?.fullNameLo ?? item.fullNameLo ?? '',
      photoUrl: item.student?.photoUrl ?? item.photoUrl,
      className: pick(item.student?.classStudents?.[0]?.class?.classNameLo, item.student?.classStudents?.[0]?.class?.classNameEn),
      stop: direction.value === 'to_school' ? item.pickupStop : item.dropoffStop,
      cardUid: item.student?.cards?.[0]?.cardUid,
      status: 'waiting',
    }));
    await applyTodayStatus();
  } catch (err) {
    console.error('Failed to load students for route:', err);
  } finally {
    loading.value = false;
  }
}

// Today's scans already made, so a reopened console shows who is on the bus.
async function applyTodayStatus() {
  try {
    const res = await api<any>(endpoints.bus.manifest);
    const byStudent = new Map<number, string>((res.data?.manifest || []).map((m: any) => [m.student?.studentId, m.status]));
    for (const s of students.value) {
      const st = byStudent.get(s.studentId);
      s.status = st === 'onboard' ? 'boarded' : st === 'alighted' ? 'alighted' : 'waiting';
    }
  } catch (err) {
    console.error('Failed to load today\'s bus status:', err);
  }
}

// ── GPS Broadcasting ──────────────────────────────────────
function startGpsBroadcasting() {
  isBroadcasting.value = true;

  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        currentLat.value = pos.coords.latitude;
        currentLng.value = pos.coords.longitude;
        currentSpeed.value = (pos.coords.speed || 0) * 3.6; // convert m/s to km/h
        gpsError.value = '';
        postLocation();
      },
      (err) => {
        // Keep watching: the error is often temporary (no signal yet). Show it until a fix arrives.
        gpsError.value = err.code === err.PERMISSION_DENIED ? t('driver_console.gps_denied') : t('driver_console.gps_unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
  } else {
    gpsError.value = t('driver_console.gps_unavailable');
  }
}

function stopGpsBroadcasting() {
  isBroadcasting.value = false;
  if (gpsWatchId != null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
}

async function postLocation() {
  if (!selectedVehicleId.value || !isRunActive.value) return;
  try {
    await api(endpoints.bus.location, {
      method: 'POST',
      body: {
        vehicleId: selectedVehicleId.value,
        routeId: selectedRouteId.value || undefined,
        latitude: currentLat.value,
        longitude: currentLng.value,
        speed: currentSpeed.value,
      },
    });
  } catch {
    // non-blocking
  }
}

function startTrip() {
  if (!selectedVehicleId.value || !selectedRouteId.value) return;
  isRunActive.value = true;
  startGpsBroadcasting();
  keepScreenOn();
  refocusInput();
}

function endTrip() {
  isRunActive.value = false;
  stopGpsBroadcasting();
  releaseScreen();
}

// ── Screen on during a run ───────────────────────────────
// A browser stops sending GPS when the phone's screen turns off, so parents would see the bus
// stand still. During a run we ask the phone to keep the screen on (Screen Wake Lock); where the
// phone does not allow it, a notice asks the driver to keep it on by hand.
interface WakeLockHandle { release: () => Promise<void> }
let wakeLock: WakeLockHandle | null = null;
const wakeLockOn = ref(false);

async function keepScreenOn() {
  const nav = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockHandle & EventTarget> } };
  if (!nav.wakeLock) return;
  try {
    const lock = await nav.wakeLock.request('screen');
    wakeLock = lock;
    wakeLockOn.value = true;
    lock.addEventListener('release', () => { wakeLockOn.value = false; });
  } catch {
    wakeLockOn.value = false;
  }
}

function releaseScreen() {
  wakeLock?.release().catch(() => null);
  wakeLock = null;
  wakeLockOn.value = false;
}

// The phone drops the lock when the app goes to the background; take it again on return.
function onVisibility() {
  if (document.visibilityState === 'visible' && isRunActive.value && !wakeLockOn.value) keepScreenOn();
}

// ── Driver account ───────────────────────────────────────
const authStore = useAuthStore();
const router = useRouter();
const driverOnly = computed(() => isDriverOnly(authStore.permissions));
async function logout() {
  if (isRunActive.value) endTrip();
  await authStore.logout();
  router.push('/');
}

// ── Smart Card Scan ──────────────────────────────────────

// USB card readers type through the Windows layout; read the physical keys so a Lao layout still works.
function onCardKey(event: KeyboardEvent) {
  const next = applyScannerKey(event, cardInput.value);
  if (next !== null) cardInput.value = next;
}
async function handleCardSubmit() {
  const uid = cardInput.value.trim();
  if (!uid) return;
  cardInput.value = '';

  await performScan({ cardUid: uid });
  refocusInput();
}

// The driver ticks a child by hand (card forgotten or none): recorded on the server
// like a tap, so the log and the parents' alert are the same.
async function manualScan(student: StudentItem, logType: 'board' | 'alight') {
  await performScan({ studentId: student.studentId, logType, studentName: pick(student.fullNameLo, student.fullNameEn) });
}

async function performScan(opts: { cardUid?: string; studentId?: number; logType?: 'board' | 'alight'; studentName?: string }) {
  try {
    const res = await api<any>(endpoints.bus.scan, {
      method: 'POST',
      body: {
        ...(opts.cardUid ? { cardUid: opts.cardUid } : { studentId: opts.studentId }),
        vehicleId: selectedVehicleId.value || undefined,
        direction: direction.value,
        logType: opts.logType || undefined,
      },
    });

    const student = res.data?.log?.student;
    const logType = res.data?.log?.logType || opts.logType || 'board';
    const name = student ? pick(student.fullNameLo, student.fullNameEn) : (opts.studentName || 'Student');

    const offRoute = !!res.data?.log?.offRoute;
    const status = logType === 'board' ? 'boarded' : 'alighted';

    // Update the student in the list; a rider from another bus is added and tagged.
    const target = students.value.find((s) => s.studentId === student?.studentId);
    if (target) {
      target.status = status;
    } else if (student) {
      students.value.unshift({
        studentId: student.studentId,
        studentCode: student.studentCode ?? '',
        fullNameEn: student.fullNameEn ?? '',
        fullNameLo: student.fullNameLo ?? '',
        photoUrl: student.photoUrl,
        cardUid: opts.cardUid,
        status,
        offRoute: true,
      });
    }

    playChime(true);
    lastScan.value = {
      key: Date.now(),
      success: true,
      name,
      code: student?.studentCode,
      photoUrl: student?.photoUrl,
      message: logType === 'board' ? t('driver_console.boarded_success') : t('driver_console.alighted_success'),
      logType,
      offRoute,
      time: nowTime(),
    };
  } catch (err) {
    playChime(false);
    lastScan.value = {
      key: Date.now(),
      success: false,
      name: opts.studentName || opts.cardUid || '',
      message: getScanErrorMessage(err, t, t('common.error')),
      time: nowTime(),
    };
  }
}

onMounted(() => {
  updateClock();
  clockTimer = setInterval(updateClock, 1000);
  loadData();
  refocusInput();
  document.addEventListener('visibilitychange', onVisibility);
});

onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer);
  stopGpsBroadcasting();
  releaseScreen();
  document.removeEventListener('visibilitychange', onVisibility);
});
</script>

<style scoped>
.pop-enter-active,
.pop-leave-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}
</style>
