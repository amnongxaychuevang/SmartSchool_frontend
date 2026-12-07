<template>
  <div class="h-dvh bg-canvas text-ink flex flex-col select-none overflow-hidden">
    <!-- Top Header -->
    <header class="h-20 px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-line bg-surface shrink-0">
      <div class="flex items-center gap-4 min-w-0">
        <div class="w-12 h-12 rounded-card bg-primary flex items-center justify-center text-white shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
          </svg>
        </div>
        <div class="min-w-0">
          <h1 class="text-xl font-bold text-ink flex items-center gap-2 min-w-0">
            <span class="truncate">{{ schoolName }}</span>
            <span class="badge-info shrink-0">{{ $t('attendance_simulator.kiosk_badge') }}</span>
          </h1>

          <!-- Gate name: shown read-only; staff change it behind the edit button -->
          <form v-if="editingGate" class="flex items-center gap-1.5 mt-0.5" @submit.prevent="saveGate">
            <label for="kiosk-gate" class="text-xs text-ink-muted">{{ $t('attendance_simulator.gate_name') }}:</label>
            <input
              id="kiosk-gate"
              ref="gateInputRef"
              v-model.trim="gateDraft"
              type="text"
              maxlength="50"
              class="input-field !h-7 !py-0 !text-xs w-44"
              :placeholder="$t('attendance_simulator.default_gate')"
              @keydown.esc.prevent="cancelGate"
            >
            <button type="submit" class="btn-primary !h-7 !px-2.5 !text-xs">{{ $t('common.save') }}</button>
            <button type="button" class="btn-ghost !h-7 !px-2.5 !text-xs" @click="cancelGate">{{ $t('common.cancel') }}</button>
          </form>
          <div v-else class="flex items-center gap-1.5 text-xs text-ink-muted mt-0.5">
            <span>{{ $t('attendance_simulator.gate_name') }}:</span>
            <span class="font-semibold text-ink">{{ gateDisplay }}</span>
            <button
              type="button"
              class="p-1 rounded text-ink-subtle hover:text-primary hover:bg-surface-2 transition-colors"
              :aria-label="$t('attendance_simulator.edit_gate')"
              :title="$t('attendance_simulator.edit_gate')"
              @click="startEditGate"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.232-6.232a2.5 2.5 0 113.536 3.536L12.536 16.536 9 17l.464-3.536z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- Center: Clock -->
      <div class="text-center shrink-0">
        <!-- The clock is the browser's: rendering it on the server too would never match. -->
        <ClientOnly>
          <div class="text-3xl lg:text-4xl font-black tnum tracking-tight text-primary">
            {{ currentTimeStr }}
          </div>
          <div class="text-xs text-ink-muted mt-0.5 font-medium">
            {{ f.dateLong(now) }}
          </div>
          <template #fallback>
            <div class="text-3xl lg:text-4xl font-black tnum tracking-tight text-primary">--:--:--</div>
            <div class="text-xs mt-0.5">&nbsp;</div>
          </template>
        </ClientOnly>
      </div>

      <!-- Controls -->
      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          class="btn-secondary !px-2.5"
          :aria-label="soundEnabled ? $t('attendance_simulator.mute') : $t('attendance_simulator.unmute')"
          :title="soundEnabled ? $t('attendance_simulator.mute') : $t('attendance_simulator.unmute')"
          @click="soundEnabled = !soundEnabled"
        >
          <svg v-if="soundEnabled" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        </button>

        <button
          type="button"
          class="btn-secondary !px-2.5"
          :aria-label="isFullscreen ? $t('attendance_simulator.exit_fullscreen') : $t('attendance_simulator.fullscreen')"
          :title="isFullscreen ? $t('attendance_simulator.exit_fullscreen') : $t('attendance_simulator.fullscreen')"
          @click="toggleFullscreen"
        >
          <svg v-if="!isFullscreen" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <LangSwitch />

        <NuxtLink to="/admin/attendance" class="btn-secondary">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {{ $t('attendance_simulator.exit_kiosk') }}
        </NuxtLink>
      </div>
    </header>

    <!-- Main Kiosk Body -->
    <main class="relative flex-1 min-h-0 p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-8 w-full overflow-y-auto lg:overflow-hidden">
      <!-- Hidden, always-focused input: USB card readers and barcode scanners type here -->
      <form class="sr-only" @submit.prevent="handleScan">
        <input
          ref="rfidInputRef"
          v-model.trim="cardUidInput"
          type="text"
          autocomplete="off"
          :aria-label="$t('attendance_simulator.card_uid')"
          @keydown="onScannerKey"
          @blur="keepFocus"
        >
      </form>

      <!-- Left / Center: scan result -->
      <div class="lg:col-span-5 min-[1800px]:col-span-3 flex flex-col items-center justify-center min-h-0 lg:overflow-y-auto">
        <transition name="pop" mode="out-in">
          <div
            v-if="lastScan"
            :key="lastScan.studentId + '-' + lastScan.time + (lastScan.duplicate ? '-dup' : '')"
            role="status"
            class="w-full max-w-md rounded-card border-2 bg-surface shadow-float overflow-hidden"
            :class="scanTone.border"
          >
            <!-- Status band -->
            <div class="px-5 py-3 flex items-center justify-center gap-2 text-white text-sm font-bold" :class="scanTone.band">
              <svg v-if="lastScan.duplicate" class="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <svg v-else-if="lastScan.logType === 'check_in'" class="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <svg v-else class="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7" />
              </svg>
              <span>
                {{ lastScan.duplicate
                  ? $t('attendance_simulator.already_scanned')
                  : lastScan.logType === 'check_in' ? $t('attendance_simulator.welcome_in') : $t('attendance_simulator.welcome_out') }}
              </span>
            </div>

            <div class="p-6 flex flex-col items-center text-center gap-4">
              <img
                v-if="lastScan.student?.photoUrl"
                :src="mediaUrl(lastScan.student.photoUrl) || undefined"
                :alt="studentDisplayName(lastScan.student)"
                class="w-36 h-36 object-cover rounded-full ring-4 ring-surface shadow-float"
              >
              <div
                v-else
                class="w-36 h-36 rounded-full ring-4 ring-surface bg-primary-soft text-primary-ink flex items-center justify-center text-5xl font-black shadow-float"
                aria-hidden="true"
              >
                {{ nameInitial(studentDisplayName(lastScan.student)) }}
              </div>

              <!-- One name only, in the interface language -->
              <div class="min-w-0 w-full">
                <h2 class="text-2xl font-black text-ink line-clamp-2 break-words">
                  {{ studentDisplayName(lastScan.student) }}
                </h2>
              </div>

              <dl class="w-full grid grid-cols-3 rounded-md border border-line bg-surface-2 divide-x divide-line">
                <div class="px-2 py-2 min-w-0">
                  <dt class="text-[11px] text-ink-muted">{{ $t('attendance_simulator.student_code') }}</dt>
                  <dd class="text-xs font-mono font-semibold text-ink truncate">{{ lastScan.student?.studentCode || '—' }}</dd>
                </div>
                <div class="px-2 py-2 min-w-0">
                  <dt class="text-[11px] text-ink-muted">{{ $t('attendance_simulator.class') }}</dt>
                  <dd class="text-sm font-semibold text-ink truncate">
                    {{ lastScan.student?.class ? ((locale === 'lo' ? lastScan.student.class.classNameLo : lastScan.student.class.classNameEn) || lastScan.student.class.classNameEn) : '—' }}
                  </dd>
                </div>
                <div class="px-2 py-2 min-w-0">
                  <dt class="text-[11px] text-ink-muted">{{ $t('attendance_simulator.time') }}</dt>
                  <dd class="text-sm font-semibold text-ink tnum">{{ f.timeWithSeconds(lastScan.time) }}</dd>
                </div>
              </dl>

              <!-- Punctuality against the school day (Settings > Attendance) -->
              <span v-if="punctuality" :class="punctuality.tone" class="!text-sm !px-3 !py-1">{{ punctuality.label }}</span>

              <p v-if="lastScan.duplicate" class="text-sm text-warning">
                {{ $t(lastScan.duplicateReason === 'min_stay' ? 'attendance_simulator.min_stay_note' : 'attendance_simulator.already_scanned_note', { time: f.time(lastScan.time) }) }}
              </p>
            </div>
          </div>

          <div
            v-else-if="scanError"
            role="alert"
            class="w-full max-w-xl rounded-card p-8 bg-danger-soft border-2 border-danger-line text-center shadow-float"
          >
            <div class="w-16 h-16 rounded-full bg-danger/15 text-danger mx-auto flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 class="text-xl font-bold text-danger mb-1">{{ $t('attendance_simulator.scan_failed') }}</h2>
            <p class="text-danger text-sm">{{ scanError }}</p>
            <p v-if="scanErrorUid" class="mt-3 text-xs text-ink-muted">
              {{ $t('attendance_simulator.scanned_code') }}: <span class="font-mono text-ink break-all">{{ scanErrorUid }}</span>
            </p>
          </div>

          <div
            v-else
            class="flex flex-col items-center justify-center p-12 text-center cursor-pointer"
            @click="focusInput"
          >
            <div class="relative w-44 h-44 flex items-center justify-center mb-6">
              <div class="absolute inset-0 rounded-full bg-primary/10 animate-ping opacity-75" />
              <div class="absolute inset-4 rounded-full bg-primary/15 animate-pulse" />
              <div class="w-28 h-28 rounded-full bg-primary flex items-center justify-center text-white shadow-float">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
              </div>
            </div>
            <h2 class="text-2xl font-black text-ink">{{ $t('attendance_simulator.waiting_scan') }}</h2>
            <p class="text-ink-muted text-sm mt-2">{{ $t('attendance_simulator.kiosk_instruction') }}</p>
          </div>
        </transition>
      </div>

      <!-- Right: today's counts and scans, read from the database -->
      <div class="lg:col-span-7 min-[1800px]:col-span-9 flex flex-col gap-4 min-h-0">
        <div class="grid grid-cols-3 gap-3 shrink-0">
          <div class="panel p-3.5 text-center">
            <p class="text-[11px] text-ink-muted font-semibold">{{ $t('attendance_simulator.stats_total') }}</p>
            <p class="text-2xl font-black text-ink tnum mt-0.5">{{ counts.checkIn + counts.checkOut }}</p>
          </div>
          <div class="panel p-3.5 text-center !border-success-line">
            <p class="text-[11px] text-success font-semibold">{{ $t('attendance_simulator.stats_in') }}</p>
            <p class="text-2xl font-black text-success tnum mt-0.5">{{ counts.checkIn }}</p>
          </div>
          <div class="panel p-3.5 text-center !border-primary/30">
            <p class="text-[11px] text-primary-ink font-semibold">{{ $t('attendance_simulator.stats_out') }}</p>
            <p class="text-2xl font-black text-primary tnum mt-0.5">{{ counts.checkOut }}</p>
          </div>
        </div>

        <!-- Section heading and gate filter, above the list box -->
        <div class="flex items-center justify-between gap-2 shrink-0 -mb-1">
          <h3 class="text-sm font-bold text-ink">{{ $t('attendance_simulator.today_scans') }}</h3>
          <div class="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs" role="group" :aria-label="$t('attendance_simulator.today_scans')">
            <button
              v-for="opt in SCOPES"
              :key="opt"
              type="button"
              class="px-3 py-1 rounded-md font-semibold transition-colors"
              :class="scope === opt ? 'bg-primary-soft text-primary-ink' : 'text-ink-muted hover:text-ink'"
              :aria-pressed="scope === opt"
              @click="setScope(opt)"
            >
              {{ opt === 'gate' ? $t('attendance_simulator.scope_gate') : $t('attendance_simulator.scope_all') }}
            </button>
          </div>
        </div>

        <div class="panel p-4 flex-1 flex flex-col min-h-0">

          <p v-if="historyError" role="alert" class="text-xs text-danger mb-2 shrink-0">{{ historyError }}</p>

          <!-- Measured to choose how many scans fill one page -->
          <div ref="listBox" class="flex-1 min-h-0 flex flex-col">
          <div v-if="historyLoading && history.length === 0" class="flex-1 flex items-center justify-center text-ink-subtle text-xs py-8">
            {{ $t('common.loading') }}
          </div>

          <div v-else-if="history.length === 0" class="flex-1 flex flex-col items-center justify-center text-ink-subtle text-xs py-8">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 mb-2 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {{ $t('attendance_simulator.today_empty') }}
          </div>

          <ul v-else class="flex-1 min-h-0 overflow-hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 min-[1800px]:grid-cols-6 gap-2 content-start">
            <li
              v-for="item in history"
              :key="item.logId"
              class="px-2.5 py-1.5 rounded-md border border-line border-l-4 text-xs min-w-0 transition-[background-color,box-shadow] duration-1000"
              :class="[accentClass(item), fresh.has(item.logId) ? 'bg-primary-soft ring-2 ring-primary/40' : 'bg-surface']"
            >
              <!-- Two short lines: direction + name, then class (+ gate) + time; the code is in the tooltip -->
              <div class="flex items-center gap-1.5 min-w-0">
                <span :class="item.logType === 'check_in' ? 'badge-success' : 'badge-info'" class="shrink-0 !px-1.5 !py-0">
                  {{ item.logType === 'check_in' ? $t('attendance_simulator.check_in') : $t('attendance_simulator.check_out') }}
                </span>
                <p class="font-semibold text-ink truncate flex-1" :title="item.code ? `${item.name} · ${item.code}` : item.name">{{ item.name }}</p>
                <span v-if="item.late" class="text-[11px] font-semibold text-warning shrink-0">{{ $t('punctuality.late_short', { m: item.late }) }}</span>
                <span v-else-if="item.early" class="text-[11px] font-semibold text-warning shrink-0">{{ $t('punctuality.early_short', { m: item.early }) }}</span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[11px] leading-4 mt-0.5">
                <span class="text-ink-subtle truncate">
                  <span>{{ itemClass(item) || '—' }}</span>
                  <span v-if="scope === 'all'"> · {{ gateLabel(item.gate) }}</span>
                </span>
                <span class="text-ink-muted tnum shrink-0">{{ f.timeWithSeconds(item.time) }}</span>
              </div>
            </li>
          </ul>
          </div>

          <PaginationBar
            class="shrink-0 !px-0 !pb-0"
            :loading="historyLoading"
            :current-page="page"
            :total-pages="totalPages"
            :total="total"
            :page-size="pageSize"
            :show-page-size="false"
            @update:page="goToPage"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ApiResponse } from '../../../infrastructure/api/types';
import type { ScanResult, TodayScans } from '../../../domain/models/School';
import { useFormat } from '../../../composables/useFormat';
import { getErrorMessage, getScanErrorMessage, isWrongKeyboardInput } from '../../../utils/errors';
import { applyScannerKey } from '../../../utils/scannerKeys';
import { useSocketClient } from '../../../infrastructure/websocket/socketClient';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { useSettingsStore } from '../../../application/stores/settings';
import LangSwitch from '../../../components/LangSwitch.vue';
const mediaUrl = useMediaUrl();

definePageMeta({ layout: 'default' });

const { t, locale } = useI18n();
const f = useFormat();
const settingsStore = useSettingsStore();

useHead({ title: () => `${t('attendance_simulator.kiosk_badge')} — ${t('attendance_simulator.kiosk_title')}` });

// Gate name is set once per kiosk and remembered on this device; empty = the default name.
const GATE_STORAGE_KEY = 'edusmart_kiosk_gate';
const gateLocation = ref('');
// The stored gate name must not depend on the screen language, or one gate would be
// logged as both "Main Gate" and "ປະຕູຫຼັກ". The default is saved as DEFAULT_GATE
// and only translated for display.
const DEFAULT_GATE = 'Main Gate';
const gateValue = computed(() => gateLocation.value || DEFAULT_GATE);
const gateLabel = (gate: string | null | undefined) => (!gate || gate === DEFAULT_GATE ? t('attendance_simulator.default_gate') : gate);
const gateDisplay = computed(() => gateLabel(gateValue.value));
const editingGate = ref(false);
const gateDraft = ref('');
const gateInputRef = ref<HTMLInputElement | null>(null);
const cardUidInput = ref('');
const rfidInputRef = ref<HTMLInputElement | null>(null);
const isFullscreen = ref(false);
const soundEnabled = ref(true);

const lastScan = ref<ScanResult | null>(null);
const scanError = ref('');
// What the reader actually typed, shown with an error so a wrong layout or card is obvious.
const scanErrorUid = ref('');
let clearTimer: ReturnType<typeof setTimeout> | null = null;

// Today's scans come from the database, so they survive reloads and every gate
// sees the same day. New scans (here or at another gate) arrive over the socket.
interface HistoryItem {
  logId: number;
  name: string;
  code: string;
  classLo: string;
  classEn: string;
  logType: 'check_in' | 'check_out';
  time: string;
  gate: string | null;
  late: number | null;
  early: number | null;
}
const SCOPES = ['gate', 'all'] as const;
const history = ref<HistoryItem[]>([]);
const page = ref(1);
// Set from the screen: as many scans as fill the list area (full rows), see fitPageSize.
const pageSize = ref(24);
const total = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));
const counts = ref({ checkIn: 0, checkOut: 0 });
const historyLoading = ref(false);
const historyError = ref('');
const scope = ref<'gate' | 'all'>('gate');
let loadedDay = '';

const schoolName = computed(() => {
  const info = settingsStore.schoolInfo;
  return (locale.value === 'lo' ? info.schoolNameLo : info.schoolNameEn) || info.schoolNameEn || t('auth.title');
});

// Clock
const now = ref(new Date());
let clockTimer: ReturnType<typeof setTimeout> | null = null;

const currentTimeStr = computed(() =>
  now.value.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Vientiane',
  })
);

// Voice clip (or fallback tone) for each outcome; see useKioskSound.
const sound = useKioskSound(soundEnabled, locale);
watch(locale, () => sound.preload());

const studentDisplayName = (s?: ScanResult['student']) => {
  if (!s) return t('attendance_simulator.card');
  return (locale.value === 'lo' ? s.fullNameLo : s.fullNameEn) || s.fullNameEn || s.studentCode;
};
// First letter for the photo placeholder; skips Lao title words (ທ້າວ, ນາງ) and leading vowels (ເ ແ ໂ ໃ ໄ).
const nameInitial = (name: string) => {
  const bare = name.replace(/^(ທ້າວ|ທ່ານ|ນາງ|ນ\.|ທ\.)\s*/, '').replace(/^[ເແໂໃໄ]+/, '');
  return (bare.charAt(0) || '?').toUpperCase();
};

// Readers type through the Windows layout; read the physical keys so a Lao layout still works.
function onScannerKey(event: KeyboardEvent) {
  const next = applyScannerKey(event, cardUidInput.value);
  if (next !== null) cardUidInput.value = next;
}

function focusInput() {
  nextTick(() => {
    rfidInputRef.value?.focus({ preventScroll: true });
  });
}

function keepFocus() {
  setTimeout(() => {
    if (document.activeElement?.tagName !== 'INPUT') {
      focusInput();
    }
  }, 250);
}

// Scans recorded at any gate, pushed by the API (AttendanceController.scanCard).
const socket = useSocketClient();
const onLiveScan = (data: ScanResult) => addScan(data);

const schoolDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Vientiane' });

async function loadToday() {
  historyLoading.value = true;
  historyError.value = '';
  try {
    const params = new URLSearchParams({ page: String(page.value), limit: String(pageSize.value) });
    if (scope.value === 'gate') params.set('gate', gateValue.value);
    const query = `?${params}`;
    const res = await useApiClient()<ApiResponse<TodayScans>>(`${API_ENDPOINTS.attendance.scansToday}${query}`);
    history.value = res.data.logs.map((log) => ({
      logId: log.logId,
      name: studentDisplayName(log.student ?? undefined),
      code: log.student?.studentCode || '',
      classLo: log.student?.classStudents?.[0]?.class.classNameLo || '',
      classEn: log.student?.classStudents?.[0]?.class.classNameEn || '',
      logType: log.logType,
      time: log.logTime,
      gate: log.gateLocationEn,
      late: log.lateMinutes,
      early: log.earlyLeaveMinutes,
    }));
    counts.value = { ...res.data.counts };
    total.value = res.data.total;
    loadedDay = schoolDay(new Date());
  } catch (err) {
    historyError.value = getErrorMessage(err);
  } finally {
    historyLoading.value = false;
  }
}

const itemClass = (item: HistoryItem) => (locale.value === 'lo' ? item.classLo || item.classEn : item.classEn || item.classLo);

// Left edge colour, readable from a distance: orange late/early, green in, blue out.
const accentClass = (item: HistoryItem) =>
  item.late || item.early ? 'border-l-warning' : item.logType === 'check_in' ? 'border-l-success' : 'border-l-primary';

// Cards that just arrived are highlighted for a few seconds, then fade back.
const fresh = ref(new Set<number>());
const FRESH_MS = 3000;
function markFresh(logId: number) {
  fresh.value = new Set(fresh.value).add(logId);
  setTimeout(() => {
    const next = new Set(fresh.value);
    next.delete(logId);
    fresh.value = next;
  }, FRESH_MS);
}

/** Adds a recorded scan (this gate's, or one pushed by the socket) unless already listed or out of scope. */
function addScan(data: ScanResult) {
  if (data.duplicate || !data.logId) return;
  if (scope.value === 'gate' && (data.gateLocation ?? '') !== gateValue.value) return;
  if (history.value.some((h) => h.logId === data.logId)) return;
  total.value += 1;
  if (data.logType === 'check_in') counts.value.checkIn += 1;
  else counts.value.checkOut += 1;
  // Newest first: only page 1 shows it; later pages shift on their next load.
  if (page.value !== 1) return;
  markFresh(data.logId);
  history.value.unshift({
    logId: data.logId,
    name: studentDisplayName(data.student),
    code: data.student?.studentCode || '',
    classLo: data.student?.class?.classNameLo || '',
    classEn: data.student?.class?.classNameEn || '',
    logType: data.logType,
    time: data.time,
    gate: data.gateLocation ?? null,
    late: data.lateMinutes ?? null,
    early: data.earlyLeaveMinutes ?? null,
  });
  if (history.value.length > pageSize.value) history.value.pop();
}

function goToPage(next: number) {
  page.value = next;
  loadToday();
  focusInput();
}

// ── Page size that fills the list area ──
const listBox = ref<HTMLElement | null>(null);
const LIST_GAP = 8; // gap-2
const ITEM_HEIGHT_GUESS = 52; // until a card is on screen to measure

/** Columns of the list grid at this width (same breakpoints as its classes). */
function listColumns(): number {
  const w = window.innerWidth;
  return w >= 1800 ? 6 : w >= 1280 ? 4 : w >= 640 ? 2 : 1;
}

/** How many cards fit: full rows that fit the height × columns (1-100, the API limit). */
function fittingPageSize(): number | null {
  const box = listBox.value;
  if (!box || !box.clientHeight) return null;
  const item = box.querySelector('li')?.offsetHeight || ITEM_HEIGHT_GUESS;
  const rows = Math.max(1, Math.floor((box.clientHeight + LIST_GAP) / (item + LIST_GAP)));
  return Math.min(100, rows * listColumns());
}

/** Applies the fitting size; keeps the first card on screen in view. Returns true if it changed. */
function fitPageSize(): boolean {
  const size = fittingPageSize();
  if (!size || size === pageSize.value) return false;
  const firstIndex = (page.value - 1) * pageSize.value;
  pageSize.value = size;
  page.value = Math.floor(firstIndex / size) + 1;
  return true;
}

let fitTimer: ReturnType<typeof setTimeout> | null = null;
let listObserver: ResizeObserver | null = null;
function watchListSize() {
  if (!listBox.value || typeof ResizeObserver === 'undefined') return;
  listObserver = new ResizeObserver(() => {
    if (fitTimer) clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { if (fitPageSize()) loadToday(); }, 200);
  });
  listObserver.observe(listBox.value);
}

function setScope(next: 'gate' | 'all') {
  if (scope.value === next) return;
  scope.value = next;
  page.value = 1;
  loadToday();
  focusInput();
}

function startEditGate() {
  gateDraft.value = gateLocation.value;
  editingGate.value = true;
  nextTick(() => gateInputRef.value?.focus());
}

function saveGate() {
  const changed = gateLocation.value !== gateDraft.value;
  gateLocation.value = gateDraft.value;
  if (changed && scope.value === 'gate') {
    page.value = 1;
    loadToday();
  }
  try {
    if (gateDraft.value) localStorage.setItem(GATE_STORAGE_KEY, gateDraft.value);
    else localStorage.removeItem(GATE_STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the name still applies until the page reloads.
  }
  editingGate.value = false;
  focusInput();
}

function cancelGate() {
  editingGate.value = false;
  focusInput();
}

// Card colours follow the outcome: repeat = warning, arriving = success, leaving = primary.
const scanTone = computed(() => {
  const s = lastScan.value;
  if (s?.duplicate) return { band: 'bg-warning', border: 'border-warning-line' };
  if (s?.logType === 'check_out') return { band: 'bg-primary', border: 'border-primary/30' };
  return { band: 'bg-success', border: 'border-success-line' };
});

// "Late 12 min" / "On time" / "Left 25 min early", from the minutes the API recorded.
const punctuality = computed(() => {
  const s = lastScan.value;
  if (!s) return null;
  if (s.excused) return { tone: 'badge-info', label: t('punctuality.excused') };
  if (s.lunchOut) return { tone: 'badge-info', label: t('punctuality.lunch_out', { time: s.lunchEnd }) };
  if (s.lateMinutes) {
    return { tone: 'badge-warning', label: t(s.afternoon ? 'punctuality.late_afternoon' : 'punctuality.late', { d: f.minutes(s.lateMinutes) }) };
  }
  if (s.earlyLeaveMinutes) return { tone: 'badge-warning', label: t('punctuality.early', { d: f.minutes(s.earlyLeaveMinutes) }) };
  if (s.logType === 'check_out' && s.dismissedAt) return { tone: 'badge-success', label: t('punctuality.dismissed', { time: s.dismissedAt }) };
  if (s.logType === 'check_in' && s.lateMinutes === 0) {
    return { tone: 'badge-success', label: t(s.afternoon ? 'punctuality.back_on_time' : 'punctuality.on_time') };
  }
  return null;
});

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
    isFullscreen.value = true;
  } else {
    document.exitFullscreen().catch(() => {});
    isFullscreen.value = false;
  }
}

async function handleScan() {
  const uid = cardUidInput.value.trim();
  if (!uid) return;
  cardUidInput.value = '';

  scanError.value = '';

  if (isWrongKeyboardInput(uid)) {
    showScanError(t('attendance_simulator.wrong_keyboard'), uid);
    focusInput();
    return;
  }

  try {
    const res = await useApiClient()<ApiResponse<ScanResult>>(API_ENDPOINTS.attendance.scanManual, {
      method: 'POST',
      body: {
        cardUid: uid,
        gateLocation: gateValue.value,
      },
    });

    const data = res.data;
    lastScan.value = data;

    if (data.duplicate) {
      // Nothing was recorded, so the day's list and counts do not change.
      sound.play('duplicate');
    } else {
      sound.play(data.logType);
      addScan(data);
    }

    if (clearTimer) clearTimeout(clearTimer);
    clearTimer = setTimeout(() => {
      lastScan.value = null;
    }, 4500);
  } catch (err) {
    showScanError(getScanErrorMessage(err, t), uid);
  } finally {
    focusInput();
  }
}

function showScanError(message: string, uid: string) {
  lastScan.value = null;
  scanError.value = message;
  scanErrorUid.value = uid;
  sound.play('error');

  if (clearTimer) clearTimeout(clearTimer);
  clearTimer = setTimeout(() => {
    scanError.value = '';
    scanErrorUid.value = '';
  }, 5000);
}

// The kiosk fills the screen: the page itself never scrolls (only the scan list does).
let previousOverflow = '';
onMounted(() => {
  previousOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  window.scrollTo(0, 0);
  settingsStore.loadSettings().catch(() => {});
  sound.preload();
  try {
    gateLocation.value = localStorage.getItem(GATE_STORAGE_KEY) ?? '';
  } catch {
    gateLocation.value = '';
  }
  clockTimer = setInterval(() => {
    now.value = new Date();
    // A kiosk left on overnight starts the new school day with that day's list.
    if (loadedDay && schoolDay(now.value) !== loadedDay) {
      page.value = 1;
      loadToday();
    }
  }, 1000);

  // Size the page to the screen before the first load; re-check once real cards are measured.
  fitPageSize();
  loadToday().then(() => nextTick(() => { if (fitPageSize()) loadToday(); }));
  watchListSize();
  socket.connect();
  socket.on('live-feed-update', onLiveScan);

  focusInput();

  document.addEventListener('fullscreenchange', () => {
    isFullscreen.value = !!document.fullscreenElement;
  });
});

onUnmounted(() => {
  document.documentElement.style.overflow = previousOverflow;
  listObserver?.disconnect();
  if (fitTimer) clearTimeout(fitTimer);
  socket.off('live-feed-update', onLiveScan);
  if (clockTimer) clearInterval(clockTimer);
  if (clearTimer) clearTimeout(clearTimer);
});
</script>

<style scoped>
.pop-enter-active {
  animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.pop-leave-active {
  animation: popOut 0.2s cubic-bezier(0.6, -0.28, 0.735, 0.045);
}
@keyframes popIn {
  from {
    transform: scale(0.85);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
@keyframes popOut {
  from {
    transform: scale(1);
    opacity: 1;
  }
  to {
    transform: scale(0.9);
    opacity: 0;
  }
}
</style>
