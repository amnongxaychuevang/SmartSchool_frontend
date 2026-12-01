<template>
  <div class="flex flex-col gap-6">
    <!-- Mode Tabs -->
    <div class="flex max-w-full items-end gap-6 overflow-x-auto">
      <TabBar
        v-model="activeTab"
        :tabs="[
          { value: 'kiosk', label: $t('attendance_simulator.tab_kiosk') },
          { value: 'simulator', label: $t('attendance_simulator.tab_simulator') },
        ]"
      />

      <NuxtLink
        to="/admin/attendance/kiosk"
        class="ml-auto btn-primary !py-1.5 !px-3.5 text-xs font-semibold flex items-center gap-1.5 shadow-md"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
        </svg>
        {{ $t('attendance_simulator.tab_kiosk') }} ({{ $t('attendance_simulator.fullscreen') }})
      </NuxtLink>
    </div>

    <!-- TAB 1: KIOSK MODE -->
    <div v-if="activeTab === 'kiosk'" class="flex flex-col gap-6">
      <!-- Quick Session Stats -->
      <div class="grid grid-cols-3 gap-3">
        <div class="panel p-3 text-center">
          <p class="text-[11px] text-ink-subtle uppercase tracking-wider font-semibold">{{ $t('attendance_simulator.stats_total') }}</p>
          <p class="text-xl sm:text-2xl font-extrabold text-ink mt-0.5">{{ history.length }}</p>
        </div>
        <div class="panel p-3 text-center border-l-4 border-l-emerald-500">
          <p class="text-[11px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-semibold">{{ $t('attendance_simulator.stats_in') }}</p>
          <p class="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{{ checkInCount }}</p>
        </div>
        <div class="panel p-3 text-center border-l-4 border-l-blue-500">
          <p class="text-[11px] text-blue-600 dark:text-blue-400 uppercase tracking-wider font-semibold">{{ $t('attendance_simulator.stats_out') }}</p>
          <p class="text-xl sm:text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">{{ checkOutCount }}</p>
        </div>
      </div>

      <!-- Main Kiosk Scanning Card & Display -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Scan / Display Box (4 cols) -->
        <div class="lg:col-span-4 flex flex-col gap-4">
          <!-- Hidden / Continuous RFID input -->
          <div class="panel p-3.5 bg-surface border-2 border-dashed border-line">
            <form class="flex gap-2" @submit.prevent="handleKioskSubmit">
              <input
                ref="kioskInputRef"
                v-model.trim="kioskUid"
                type="text"
                class="input-field flex-1 text-center text-sm sm:text-base font-sans"
                :class="kioskUid ? '!font-mono !font-semibold tracking-wider' : ''"
                :placeholder="$t('attendance_simulator.scan_input_placeholder')"
                :disabled="scanning"
                autocomplete="off"
                @blur="handleInputBlur"
              >
              <button
                type="submit"
                class="btn-primary shrink-0 text-xs"
                :disabled="!kioskUid || scanning"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                {{ scanning ? $t('attendance_simulator.scanning') : $t('attendance_simulator.simulate_tap') }}
              </button>
            </form>
            <p class="text-xs text-ink-subtle text-center mt-2">
              {{ $t('attendance_simulator.kiosk_instruction') }}
            </p>
          </div>

          <!-- Dynamic Result Banner -->
          <div
            v-if="kioskLastScan"
            class="panel p-4 sm:p-5 rounded-2xl transition-all shadow-md"
            :class="kioskLastScan.duplicate
              ? 'bg-warning-soft border-warning-line'
              : kioskLastScan.logType === 'check_in'
                ? 'bg-gradient-to-br from-emerald-500/15 via-emerald-500/5 to-transparent border-emerald-500/30'
                : 'bg-gradient-to-br from-blue-500/15 via-blue-500/5 to-transparent border-blue-500/30'"
          >
            <div class="flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
              <!-- Student Photo / Avatar -->
              <div class="relative shrink-0">
                <img
                  v-if="kioskLastScan.student?.photoUrl"
                  :src="kioskLastScan.student.photoUrl"
                  :alt="studentDisplayName(kioskLastScan.student)"
                  class="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl border-2 border-surface shadow-md"
                >
                <div
                  v-else
                  class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border-2 border-surface shadow-md bg-brand-500/20 text-brand-600 flex items-center justify-center text-3xl font-black"
                >
                  {{ (kioskLastScan.student?.fullNameEn || 'S').charAt(0).toUpperCase() }}
                </div>

                <!-- Check badge icon -->
                <span
                  class="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white shadow-md font-bold"
                  :class="kioskLastScan.duplicate ? 'bg-warning' : kioskLastScan.logType === 'check_in' ? 'bg-emerald-500' : 'bg-blue-500'"
                >
                  <svg v-if="kioskLastScan.duplicate" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <svg v-else-if="kioskLastScan.logType === 'check_in'" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <svg v-else class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7" />
                  </svg>
                </span>
              </div>

              <!-- Student Details & Greeting -->
              <div class="flex-1 text-center sm:text-left min-w-0">
                <span
                  class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5"
                  :class="kioskLastScan.duplicate
                    ? 'bg-warning/20 text-warning'
                    : kioskLastScan.logType === 'check_in'
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-blue-500/20 text-blue-700 dark:text-blue-300'"
                >
                  {{ kioskLastScan.duplicate
                    ? $t('attendance_simulator.already_scanned')
                    : kioskLastScan.logType === 'check_in' ? $t('attendance_simulator.welcome_in') : $t('attendance_simulator.welcome_out') }}
                </span>
                <p v-if="kioskLastScan.duplicate" class="text-xs text-warning mb-1">
                  {{ $t(kioskLastScan.duplicateReason === 'min_stay' ? 'attendance_simulator.min_stay_note' : 'attendance_simulator.already_scanned_note', { time: f.time(kioskLastScan.time) }) }}
                </p>

                <h3 class="text-lg sm:text-xl font-black text-ink truncate">
                  {{ studentDisplayName(kioskLastScan.student) }}
                </h3>

                <p v-if="locale === 'lo' && kioskLastScan.student?.fullNameEn" class="text-xs text-ink-subtle truncate">
                  {{ kioskLastScan.student.fullNameEn }}
                </p>

                <div class="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-xs">
                  <span class="px-2 py-0.5 rounded-md bg-surface border border-line font-mono font-semibold text-ink text-[11px]">
                    ID: {{ kioskLastScan.student?.studentCode || '—' }}
                  </span>
                  <span v-if="kioskLastScan.student?.class" class="px-2 py-0.5 rounded-md bg-surface border border-line font-medium text-ink text-[11px]">
                    {{ (locale === 'lo' ? kioskLastScan.student.class.classNameLo : kioskLastScan.student.class.classNameEn) || kioskLastScan.student.class.classNameEn }}
                  </span>
                  <span class="px-2 py-0.5 rounded-md bg-surface border border-line font-mono text-ink-subtle text-[11px]">
                    {{ f.timeWithSeconds(kioskLastScan.time) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Error Alert Card -->
          <div
            v-else-if="kioskError"
            role="alert"
            class="panel p-5 rounded-xl bg-danger-soft border-2 border-danger-line text-center flex flex-col items-center justify-center gap-2.5 animate-shake"
          >
            <span class="w-10 h-10 rounded-full bg-danger/20 text-danger flex items-center justify-center">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
            <div>
              <p class="font-bold text-danger text-base">{{ $t('attendance_simulator.scan_failed') }}</p>
              <p class="text-xs text-danger mt-0.5">{{ kioskError }}</p>
            </div>
          </div>

          <!-- Waiting Idle State Card -->
          <div
            v-else
            class="panel p-6 sm:p-8 rounded-xl border-2 border-dashed border-line text-center flex flex-col items-center justify-center gap-3 text-ink-subtle"
          >
            <div class="relative w-14 h-14 rounded-full bg-surface-sunken flex items-center justify-center text-ink-subtle">
              <span class="absolute inset-0 rounded-full animate-ping opacity-25 bg-brand-500" />
              <svg class="w-7 h-7 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <div>
              <p class="font-semibold text-sm text-ink">{{ $t('attendance_simulator.waiting_scan') }}</p>
              <p class="text-xs text-ink-subtle mt-1 max-w-sm">
                {{ $t('attendance_simulator.kiosk_instruction') }}
              </p>
            </div>
          </div>
        </div>

        <!-- Live Session Feed (8 cols) -->
        <div class="lg:col-span-8">
          <section class="panel overflow-hidden h-full flex flex-col">
            <div class="px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <h3 class="font-bold text-xs text-ink uppercase tracking-wider">{{ $t('attendance_simulator.history') }}</h3>
                <span class="text-xs text-ink-subtle">({{ filteredHistory.length }})</span>
              </div>
              <SearchInput v-model="historySearch" class="w-full sm:w-56" :placeholder="$t('cards_admin.search')" />
            </div>

            <div class="flex-1 overflow-auto max-h-[460px]">
              <EmptyState v-if="!filteredHistory.length" :title="$t('attendance_simulator.history_empty')" size="sm" />
              <table v-else class="w-full text-left border-collapse">
                <thead class="sticky top-0 bg-surface-2/90 backdrop-blur-sm border-b border-line text-[11px] font-semibold text-ink-subtle uppercase">
                  <tr>
                    <th class="py-2 pl-3 pr-2 w-10 text-center">#</th>
                    <th class="py-2 px-2 w-10" />
                    <th class="py-2 px-2">{{ $t('cards_admin.col_student') }}</th>
                    <th class="py-2 px-2">{{ $t('cards_admin.col_student_code') }}</th>
                    <th class="py-2 px-2">{{ locale === 'lo' ? 'ຫ້ອງ' : 'Class' }}</th>
                    <th class="py-2 px-2 text-center">{{ $t('common.status') }}</th>
                    <th class="py-2 pl-2 pr-3 text-right">{{ locale === 'lo' ? 'ເວລາ' : 'Time' }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line">
                  <tr
                    v-for="(h, i) in paginatedHistory"
                    :key="`${h.cardUid}:${h.time}`"
                    class="hover:bg-surface-sunken/40 transition-colors"
                  >
                    <td class="py-2 pl-3 pr-2 text-center text-xs text-ink-subtle tnum">{{ (historyPage - 1) * historyPageSize + i + 1 }}</td>
                    <td class="py-2 px-2">
                      <img
                        v-if="h.photoUrl"
                        :src="h.photoUrl"
                        :alt="h.name"
                        class="w-8 h-8 rounded-full object-cover border border-line shrink-0"
                      >
                      <div
                        v-else
                        class="w-8 h-8 rounded-full bg-primary-soft border border-primary/20 text-primary-ink flex items-center justify-center shrink-0"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                        </svg>
                      </div>
                    </td>
                    <td class="py-2 px-2 font-semibold text-ink text-xs whitespace-nowrap">{{ h.name }}</td>
                    <td class="py-2 px-2 text-xs text-ink-subtle font-mono whitespace-nowrap">{{ h.code || '—' }}</td>
                    <td class="py-2 px-2 text-xs text-ink-muted whitespace-nowrap">{{ h.className || '—' }}</td>
                    <td class="py-2 px-2 text-center whitespace-nowrap">
                      <span
                        class="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        :class="h.logType === 'check_in'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'"
                      >
                        {{ h.logType === 'check_in' ? $t('attendance_simulator.check_in') : $t('attendance_simulator.check_out') }}
                      </span>
                    </td>
                    <td class="py-2 pl-2 pr-3 text-right text-xs text-ink-subtle font-mono whitespace-nowrap tnum">
                      {{ f.timeWithSeconds(h.time) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <PaginationBar
              v-if="filteredHistory.length"
              :current-page="historyPage"
              :total-pages="historyTotalPages"
              :total="filteredHistory.length"
              :page-size="historyPageSize"
              @update:page="(p) => historyPage = p"
              @update:page-size="(s) => { historyPageSize = s; historyPage = 1; }"
            />
          </section>
        </div>
      </div>
    </div>

    <!-- TAB 2: MANUAL SIMULATOR MODE (ORIGINAL DROPDOWN) -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Tap form -->
      <form
        class="panel p-4 lg:col-span-4 flex flex-col gap-3"
        @submit.prevent="tapSimulator"
      >
        <div>
          <label for="card-search" class="block mb-1.5 text-xs font-semibold">{{
            $t("attendance_simulator.card")
          }}</label>
          <div class="relative">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="card-search"
              :value="cardPickerOpen ? search : selectedCardLabel"
              type="text"
              autocomplete="off"
              class="input-field pl-9 pr-8 text-xs"
              :placeholder="cards.length ? $t('attendance_simulator.search_card') : $t('attendance_simulator.no_cards')"
              :disabled="!cards.length"
              @focus="openCardPicker"
              @click="openCardPicker"
              @input="onCardSearchInput"
              @blur="cardPickerOpen = false"
              @keydown.esc="cardPickerOpen = false"
            >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
            <ul
              v-if="cardPickerOpen"
              class="absolute z-30 mt-1 w-full panel-float py-1 max-h-60 overflow-y-auto scrollbar-thin"
            >
              <li
                v-for="c in filteredCards"
                :key="c.cardId"
                :class="[
                  'px-3 py-2 cursor-pointer flex items-center justify-between gap-2 text-xs hover:bg-primary-soft transition-colors',
                  c.cardId === selectedCardId ? 'bg-primary-soft/60 font-semibold' : '',
                ]"
                @mousedown.prevent="selectSimCard(c)"
              >
                <div class="min-w-0">
                  <p class="text-ink truncate">{{ cardStudentName(c) }}</p>
                  <p class="text-[11px] text-ink-subtle font-mono truncate">{{ c.student?.studentCode }} · {{ c.cardUid }}</p>
                </div>
              </li>
              <li v-if="filteredCards.length === 0" class="px-3 py-3 text-xs text-ink-subtle text-center">
                {{ $t("attendance_simulator.no_cards") }}
              </li>
            </ul>
          </div>
        </div>

        <FormField :label="$t('attendance_simulator.gate_optional')" for="gate">
          <input
            id="gate"
            v-model.trim="gate"
            type="text"
            maxlength="50"
            class="input-field text-xs"
            :placeholder="$t('attendance_simulator.gate_placeholder')"
          >
        </FormField>

        <div class="flex items-center justify-between gap-3 pt-1">
          <p class="text-[11px] text-ink-subtle">
            {{ $t("attendance_simulator.auto_direction") }}
          </p>
          <button
            type="submit"
            class="btn-primary text-xs shrink-0"
            :disabled="!selectedCard || scanning"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            {{
              scanning
                ? $t("attendance_simulator.scanning")
                : $t("attendance_simulator.simulate_tap")
            }}
          </button>
        </div>

        <p
          v-if="error"
          role="alert"
          class="rounded border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          {{ $t("attendance_simulator.scan_failed") }}: {{ error }}
        </p>
      </form>

      <!-- Taps recorded in this session -->
      <section class="panel lg:col-span-8 overflow-hidden flex flex-col">
        <div class="px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <h3 class="font-bold text-xs text-ink uppercase tracking-wider">
              {{ $t("attendance_simulator.history") }}
            </h3>
            <span class="text-xs text-ink-subtle">({{ filteredHistory.length }})</span>
          </div>
          <SearchInput v-model="historySearch" class="w-full sm:w-56" :placeholder="$t('cards_admin.search')" />
        </div>
        <EmptyState v-if="!filteredHistory.length" :title="$t('attendance_simulator.history_empty')" size="sm" />
        <div v-else class="flex-1 overflow-auto max-h-[460px]">
          <table class="w-full text-left border-collapse">
            <thead class="sticky top-0 bg-surface-2/90 backdrop-blur-sm border-b border-line text-[11px] font-semibold text-ink-subtle uppercase">
              <tr>
                <th class="py-2 pl-3 pr-2 w-10 text-center">#</th>
                <th class="py-2 px-2 w-10" />
                <th class="py-2 px-2">{{ $t('cards_admin.col_student') }}</th>
                <th class="py-2 px-2">{{ $t('cards_admin.col_student_code') }}</th>
                <th class="py-2 px-2">{{ $t('cards_admin.col_uid') }}</th>
                <th class="py-2 px-2">{{ $t('attendance_simulator.gate_name') }}</th>
                <th class="py-2 px-2 text-center">{{ $t('common.status') }}</th>
                <th class="py-2 pl-2 pr-3 text-right">{{ locale === 'lo' ? 'ເວລາ' : 'Time' }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr
                v-for="(h, i) in paginatedHistory"
                :key="`${h.cardUid}:${h.time}`"
                class="hover:bg-surface-sunken/30 transition-colors"
              >
                <td class="py-2 pl-3 pr-2 text-center text-xs text-ink-subtle tnum">{{ (historyPage - 1) * historyPageSize + i + 1 }}</td>
                <td class="py-2 px-2">
                  <img
                    v-if="h.photoUrl"
                    :src="h.photoUrl"
                    :alt="h.name"
                    class="w-8 h-8 rounded-full object-cover border border-line shrink-0"
                  >
                  <div
                    v-else
                    class="w-8 h-8 rounded-full bg-primary-soft border border-primary/20 text-primary-ink flex items-center justify-center shrink-0"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </div>
                </td>
                <td class="py-2 px-2 text-xs font-semibold text-ink whitespace-nowrap">{{ h.name }}</td>
                <td class="py-2 px-2 text-xs text-ink-subtle font-mono whitespace-nowrap">{{ h.code || '—' }}</td>
                <td class="py-2 px-2 text-xs text-ink-subtle font-mono whitespace-nowrap">{{ h.cardUid }}</td>
                <td class="py-2 px-2 text-xs text-ink-muted whitespace-nowrap">{{ h.gate || '—' }}</td>
                <td class="py-2 px-2 text-center whitespace-nowrap">
                  <span
                    :class="
                      h.logType === 'check_in' ? 'badge-success !text-[11px] !py-0.5' : 'badge-info !text-[11px] !py-0.5'
                    "
                  >
                    {{
                      h.logType === "check_in"
                        ? $t("attendance_simulator.check_in")
                        : $t("attendance_simulator.check_out")
                    }}
                  </span>
                </td>
                <td class="py-2 pl-2 pr-3 text-right text-xs text-ink-subtle tnum font-mono whitespace-nowrap">
                  {{ f.timeWithSeconds(h.time) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <PaginationBar
          v-if="filteredHistory.length"
          :current-page="historyPage"
          :total-pages="historyTotalPages"
          :total="filteredHistory.length"
          :page-size="historyPageSize"
          @update:page="(p) => historyPage = p"
          @update:page-size="(s) => { historyPageSize = s; historyPage = 1; }"
        />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import type { ApiResponse } from "../../../infrastructure/api/types";
import type { ScanResult } from "../../../domain/models/School";
import type { Card } from "../../../domain/models/Academics";
import { useFormat } from "../../../composables/useFormat";
import { getErrorMessage, getScanErrorMessage, isWrongKeyboardInput } from "../../../utils/errors";
import { useApiClient } from "../../../infrastructure/api/apiClient";
import { API_ENDPOINTS } from "../../../infrastructure/api/endpoints";
import { academicsRepository } from "../../../infrastructure/api/AcademicsRepository";

definePageMeta({ layout: "admin" });

const { t, locale } = useI18n();
const f = useFormat();
useHead({ title: () => t("attendance_simulator.title") });

const activeTab = ref<"kiosk" | "simulator">("kiosk");

// Web Audio API Synthesizer for instant audible feedback
function playTone(freq: number, type: OscillatorType, duration: number, delayMs = 0) {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  setTimeout(() => {
    try {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
      setTimeout(() => ctx.close().catch(() => {}), duration * 1000 + 100);
    } catch {
      // Audio autoplay policy may suppress; ignore safely
    }
  }, delayMs);
}

function playSuccessChime() {
  playTone(523.25, 'sine', 0.12, 0);   // C5
  playTone(659.25, 'sine', 0.12, 100); // E5
  playTone(783.99, 'sine', 0.25, 200); // G5
}

// Repeat scan: one soft low tone, clearly not the success chime.
function playRepeatTone() {
  playTone(440, 'sine', 0.18, 0);
}

function playErrorBuzzer() {
  playTone(180, 'sawtooth', 0.22, 0);
  playTone(140, 'sawtooth', 0.3, 140);
}

// Cards and Form
const cards = ref<Card[]>([]);
const search = ref("");
const selectedCardId = ref<number | null>(null);
const gate = ref("Main Gate");
const scanning = ref(false);
const error = ref("");

// Kiosk specific state
const kioskUid = ref("");
const kioskInputRef = ref<HTMLInputElement | null>(null);
const kioskLastScan = ref<ScanResult | null>(null);
const kioskError = ref("");
let kioskClearTimer: ReturnType<typeof setTimeout> | null = null;

interface HistoryEntry {
  cardUid: string;
  name: string;
  code: string;
  className?: string;
  photoUrl?: string | null;
  gate: string;
  logType: ScanResult["logType"];
  time: string;
}

const history = ref<HistoryEntry[]>([]);
const historyStorageKey = () => `edusmart_attendance_history_${new Date().toISOString().slice(0, 10)}`;

const checkInCount = computed(() => history.value.filter(h => h.logType === 'check_in').length);
const checkOutCount = computed(() => history.value.filter(h => h.logType === 'check_out').length);

const historySearch = ref('');
const historyPage = ref(1);
const historyPageSize = ref(15);
const filteredHistory = computed(() => {
  const q = historySearch.value.trim().toLowerCase();
  if (!q) return history.value;
  return history.value.filter((h) =>
    [h.name, h.code, h.cardUid, h.className, h.gate].some((v) => v?.toLowerCase().includes(q)),
  );
});
const historyTotalPages = computed(() => Math.max(1, Math.ceil(filteredHistory.value.length / historyPageSize.value)));
const paginatedHistory = computed(() => {
  const start = (historyPage.value - 1) * historyPageSize.value;
  return filteredHistory.value.slice(start, start + historyPageSize.value);
});
watch([historySearch, historyPageSize], () => {
  historyPage.value = 1;
});

watch(
  history,
  (val) => {
    if (!import.meta.client) return;
    try {
      localStorage.setItem(historyStorageKey(), JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  },
  { deep: true },
);

const cardStudentName = (c: Card) =>
  (locale.value === "lo" ? c.student?.fullNameLo : c.student?.fullNameEn) ||
  c.student?.fullNameEn ||
  "";

const studentDisplayName = (s?: ScanResult['student']) => {
  if (!s) return 'Student';
  return (locale.value === 'lo' ? s.fullNameLo : s.fullNameEn) || s.fullNameEn || s.studentCode;
};

const filteredCards = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return cards.value;
  return cards.value.filter((c) =>
    [
      c.cardUid,
      c.student?.studentCode,
      c.student?.fullNameEn,
      c.student?.fullNameLo,
    ].some((v) => v?.toLowerCase().includes(q)),
  );
});

const selectedCard = computed(
  () => cards.value.find((c) => c.cardId === selectedCardId.value) ?? null,
);

const cardPickerOpen = ref(false);
const selectedCardLabel = computed(() => {
  const c = selectedCard.value;
  if (!c) return '';
  return `${cardStudentName(c)} · ${c.student?.studentCode ?? ''} · ${c.cardUid}`;
});
const openCardPicker = () => {
  search.value = '';
  cardPickerOpen.value = true;
};
const onCardSearchInput = (e: Event) => {
  search.value = (e.target as HTMLInputElement).value;
  cardPickerOpen.value = true;
};
const selectSimCard = (c: Card) => {
  selectedCardId.value = c.cardId;
  search.value = '';
  cardPickerOpen.value = false;
};

function focusKioskInput() {
  nextTick(() => {
    if (kioskInputRef.value && activeTab.value === 'kiosk') {
      kioskInputRef.value.focus();
    }
  });
}

function handleInputBlur() {
  if (activeTab.value === 'kiosk' && !scanning.value) {
    // Keep focus on reader input for continuous hands-free RFID scanning
    setTimeout(() => {
      if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'SELECT') {
        focusKioskInput();
      }
    }, 300);
  }
}


onMounted(async () => {
  try {
    const saved = localStorage.getItem(historyStorageKey());
    if (saved) history.value = JSON.parse(saved);
  } catch {
    // ignore invalid stored JSON
  }

  focusKioskInput();

  try {
    const res = await academicsRepository.getCards({
      status: "active",
      limit: 500,
    });
    cards.value = res.cards;
  } catch (err) {
    error.value = getErrorMessage(err);
  }
});

onUnmounted(() => {
  if (kioskClearTimer) clearTimeout(kioskClearTimer);
});

async function processCardUid(uid: string) {
  scanning.value = true;
  error.value = "";
  kioskError.value = "";

  try {
    const res = await useApiClient()<ApiResponse<ScanResult>>(
      API_ENDPOINTS.attendance.scanManual,
      {
        method: "POST",
        body: {
          cardUid: uid,
          ...(gate.value ? { gateLocation: gate.value } : {}),
        },
      },
    );

    const scanData = res.data;
    kioskLastScan.value = scanData;
    if (kioskClearTimer) clearTimeout(kioskClearTimer);
    kioskClearTimer = setTimeout(() => {
      kioskLastScan.value = null;
    }, 7000);

    // A repeat scan recorded nothing: no history entry, no count.
    if (scanData.duplicate) {
      playRepeatTone();
      return true;
    }
    playSuccessChime();

    const studentInfo = scanData.student;
    const studentNameStr = studentDisplayName(studentInfo);
    const classNameStr = studentInfo?.class
      ? ((locale.value === 'lo' ? studentInfo.class.classNameLo : studentInfo.class.classNameEn) || studentInfo.class.classNameEn)
      : '';

    history.value.unshift({
      cardUid: uid,
      name: studentNameStr,
      code: studentInfo?.studentCode || '',
      className: classNameStr,
      photoUrl: studentInfo?.photoUrl,
      gate: gate.value,
      logType: scanData.logType,
      time: scanData.time,
    });

    return true;
  } catch (err) {
    const msg = getScanErrorMessage(err, t);
    kioskError.value = msg;
    error.value = msg;
    playErrorBuzzer();

    if (kioskClearTimer) clearTimeout(kioskClearTimer);
    kioskClearTimer = setTimeout(() => {
      kioskError.value = "";
    }, 5000);

    return false;
  } finally {
    scanning.value = false;
    focusKioskInput();
  }
}

async function handleKioskSubmit() {
  const uid = kioskUid.value.trim();
  if (!uid || scanning.value) return;
  kioskUid.value = "";
  if (isWrongKeyboardInput(uid)) {
    const msg = `${t('attendance_simulator.wrong_keyboard')} (${uid})`;
    kioskError.value = msg;
    error.value = msg;
    playErrorBuzzer();
    if (kioskClearTimer) clearTimeout(kioskClearTimer);
    kioskClearTimer = setTimeout(() => { kioskError.value = ""; }, 5000);
    return;
  }
  await processCardUid(uid);
}

async function tapSimulator() {
  const card = selectedCard.value;
  if (!card) return;
  await processCardUid(card.cardUid);
}
</script>
