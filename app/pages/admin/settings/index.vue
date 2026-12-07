<template>
  <div class="flex flex-col gap-6 page-enter">
    <PageHeader
      :title="$t('settings.title')"
      :subtitle="$t('settings.subtitle')"
    />

    <div v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm flex items-center justify-between gap-4">
      <span>{{ $t('settings_ui.load_error') }}: {{ loadError }}</span>
      <button type="button" class="btn-secondary" @click="load">{{ $t('common.refresh') }}</button>
    </div>

    <LoadingSpinner v-if="loading" />

    <div v-else class="flex flex-col gap-4">
      <!-- Tabs -->
      <div role="tablist" class="flex self-start max-w-full overflow-x-auto gap-6">
        <button
          v-for="tab in tabs"
          :id="`tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :aria-controls="`panel-${tab.id}`"
          :class="[
            'flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-colors border-b-2',
            activeTab === tab.id ? 'border-teal-500 text-teal-600 dark:text-teal-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white',
          ]"
          @click="selectTab(tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- School information -->
      <section v-show="activeTab === 'school'" id="panel-school" role="tabpanel" aria-labelledby="tab-school" class="panel p-6 max-w-3xl">
        <form class="flex flex-col gap-4" @submit.prevent="handleSchoolSave">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField class="flex flex-col gap-1.5" :label="$t('settings.school_name_lo')" required for="school-name-lo">
              <input id="school-name-lo" v-model="schoolForm.schoolNameLo" type="text" required maxlength="150" class="input-field">
            </FormField>
            <FormField class="flex flex-col gap-1.5" :label="$t('settings.school_name_en')" required for="school-name-en">
              <input id="school-name-en" v-model="schoolForm.schoolNameEn" type="text" required maxlength="150" class="input-field">
            </FormField>
            <FormField class="flex flex-col gap-1.5" :label="$t('settings.contact_email')" for="school-email">
              <input id="school-email" v-model="schoolForm.contactEmail" type="email" maxlength="150" class="input-field">
            </FormField>
            <FormField class="flex flex-col gap-1.5" :label="$t('settings.contact_phone')" for="school-phone">
              <input id="school-phone" v-model="schoolForm.contactPhone" type="text" maxlength="30" class="input-field">
            </FormField>
          </div>

          <p v-if="saveError" role="alert" class="text-sm text-danger">{{ saveError }}</p>

          <div class="flex items-center justify-end gap-3">
            <button type="submit" :disabled="savingSchool" class="btn-primary">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              {{ savingSchool ? $t('common.saving') : $t('settings.save') }}
            </button>
          </div>
        </form>
      </section>

      <!-- School account parents transfer top-ups to -->
      <section v-show="activeTab === 'payment'" id="panel-payment" role="tabpanel" aria-labelledby="tab-payment" class="panel p-6 max-w-3xl flex flex-col gap-4">
        <p class="text-sm text-ink-muted">{{ $t('payment_info.subtitle') }}</p>

        <form class="flex flex-col gap-5" @submit.prevent="handlePaymentTabSave">
          <div class="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField class="flex flex-col gap-1.5" :label="$t('payment_info.bank_name')" required for="pay-bank">
                <input id="pay-bank" v-model="paymentForm.bankName" type="text" required maxlength="100" class="input-field" placeholder="BCEL">
              </FormField>
              <FormField class="flex flex-col gap-1.5" :label="$t('payment_info.account_number')" required for="pay-number">
                <input id="pay-number" v-model="paymentForm.accountNumber" type="text" required maxlength="50" class="input-field tnum">
              </FormField>
              <FormField class="flex flex-col gap-1.5 sm:col-span-2" :label="$t('payment_info.account_name')" required for="pay-name">
                <input id="pay-name" v-model="paymentForm.accountName" type="text" required maxlength="150" class="input-field">
              </FormField>
              <FormField class="flex flex-col gap-1.5 sm:col-span-2" :label="$t('payment_info.note')" for="pay-note">
                <input id="pay-note" v-model="paymentForm.note" type="text" maxlength="255" class="input-field" :placeholder="$t('payment_info.note_placeholder')">
              </FormField>
            </div>

            <div class="flex flex-col gap-1.5">
              <span class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('payment_info.qr') }}</span>
              <div class="relative">
                <label class="relative aspect-square rounded-lg border border-dashed border-line-strong bg-surface-2 flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary transition-colors">
                  <img v-if="qrPreview" :src="qrPreview" :alt="$t('payment_info.qr')" class="w-full h-full object-contain">
                  <span v-else class="text-xs text-ink-subtle text-center px-3">{{ $t('payment_info.qr_hint') }}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onQrChange">
                </label>
                <button
                  v-if="qrPreview"
                  type="button"
                  class="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 text-white border-2 border-white shadow flex items-center justify-center hover:bg-red-700 transition-colors"
                  :title="$t('common.delete')"
                  :aria-label="$t('common.delete')"
                  @click="removeQr"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Low balance alert: the default for parents who set none -->
          <div class="flex flex-col gap-3 pt-1">
            <div>
              <h3 class="text-sm font-semibold">{{ $t('low_balance.title') }}</h3>
              <p class="text-xs text-ink-muted mt-0.5">{{ $t('low_balance.subtitle') }}</p>
            </div>
            <FormField class="flex flex-col gap-1.5" :label="$t('low_balance.threshold')" for="low-balance">
              <input id="low-balance" v-model.number="lowBalanceInput" type="number" min="0" step="1000" class="input-field tnum w-48" :placeholder="$t('low_balance.off')">
            </FormField>
          </div>

          <p v-if="paymentError" role="alert" class="text-sm text-danger">{{ paymentError }}</p>
          <p v-if="lowBalanceError" role="alert" class="text-sm text-danger">{{ lowBalanceError }}</p>

          <div class="flex items-center justify-end gap-3 pt-1">
            <button type="submit" :disabled="savingPayment || savingLowBalance" class="btn-primary">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              {{ (savingPayment || savingLowBalance) ? $t('common.saving') : $t('settings.save') }}
            </button>
          </div>
        </form>
      </section>

      <!-- Attendance: auto absence on the left; gate scans and the day-off reminder on the right.
           One form, one Save: it stores all three settings. -->
      <form v-show="activeTab === 'attendance'" id="panel-attendance" role="tabpanel" aria-labelledby="tab-attendance" class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start" @submit.prevent="handleAttendanceSave">
        <div class="flex flex-col gap-4 min-w-0">
          <!-- Automatic absence at the daily cut-off -->
          <section class="panel p-5 flex flex-col gap-4" aria-labelledby="auto-absence-title">
            <div>
              <h2 id="auto-absence-title" class="text-base font-bold text-ink">{{ $t('auto_absence.title') }}</h2>
              <p class="text-sm text-ink-muted mt-1">{{ $t('auto_absence.subtitle') }}</p>
            </div>

            <div class="flex flex-col gap-4">
              <label class="flex items-center gap-3 cursor-pointer self-start">
                <input v-model="autoAbsenceForm.enabled" type="checkbox" class="h-4 w-4 accent-primary">
                <span class="text-sm font-semibold">{{ $t('auto_absence.enabled') }}</span>
              </label>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label for="aa-cutoff" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('auto_absence.cutoff') }}</label>
                  <input id="aa-cutoff" v-model="autoAbsenceForm.cutoffTime" type="time" required class="input-field tnum w-full" :disabled="!autoAbsenceForm.enabled">
                  <p class="text-xs text-ink-subtle">{{ $t('auto_absence.cutoff_hint') }}</p>
                </div>
                <label class="flex items-start gap-3 cursor-pointer sm:pt-7">
                  <input v-model="autoAbsenceForm.notifyParents" type="checkbox" class="mt-0.5 h-4 w-4 accent-primary" :disabled="!autoAbsenceForm.enabled">
                  <span class="text-sm">{{ $t('auto_absence.notify_parents') }}</span>
                </label>
              </div>

              <fieldset class="flex flex-col gap-2" :disabled="!autoAbsenceForm.enabled">
                <legend class="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">{{ $t('auto_absence.school_days') }}</legend>
                <div class="flex flex-wrap gap-2">
                  <label
                    v-for="d in WEEKDAYS"
                    :key="d"
                    :class="[
                      'h-9 px-3 inline-flex items-center gap-2 rounded-lg border text-sm cursor-pointer select-none',
                      autoAbsenceForm.schoolDays.includes(d) ? 'border-primary bg-primary-soft text-primary-ink font-semibold' : 'border-line text-ink-muted',
                    ]"
                  >
                    <input v-model="autoAbsenceForm.schoolDays" type="checkbox" :value="d" class="sr-only">
                    {{ $t(`auto_absence.day_${d}`) }}
                  </label>
                </div>
              </fieldset>

              <p class="rounded-lg border border-line bg-surface-2 px-4 py-3 text-xs text-ink-muted">{{ $t('auto_absence.rules') }}</p>

              <p v-if="autoAbsenceError" role="alert" class="text-sm text-danger">{{ autoAbsenceError }}</p>

              <!-- Run now acts on today; it is not a save, so it stays here -->
              <div v-if="canRunAutoAbsence" class="flex flex-wrap items-center justify-end gap-3">
                <button type="button" class="btn-secondary" :disabled="runningAutoAbsence" @click="handleRunAutoAbsence">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
                  {{ runningAutoAbsence ? $t('common.saving') : $t('auto_absence.run_now') }}
                </button>
              </div>
            </div>
          </section>
        </div>

        <div class="flex flex-col gap-4 min-w-0">
          <!-- Gate scans: repeat-scan guard -->
          <section class="panel p-5 flex flex-col gap-4 min-w-0" aria-labelledby="scan-settings-title">
            <div>
              <h2 id="scan-settings-title" class="text-base font-bold text-ink">{{ $t('scan_settings.title') }}</h2>
              <p class="text-sm text-ink-muted mt-1">{{ $t('scan_settings.subtitle') }}</p>
            </div>

            <div class="flex flex-col gap-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label for="scan-start" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('scan_settings.school_start') }}</label>
                  <input id="scan-start" v-model="scanForm.schoolStart" type="time" required class="input-field tnum w-full">
                  <p class="text-xs text-ink-subtle">{{ $t('scan_settings.school_start_hint') }}</p>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label for="scan-end" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('scan_settings.school_end') }}</label>
                  <input id="scan-end" v-model="scanForm.schoolEnd" type="time" required class="input-field tnum w-full">
                  <p class="text-xs text-ink-subtle">{{ $t('scan_settings.school_end_hint') }}</p>
                </div>
              </div>
              <div class="flex flex-col gap-3 rounded-md border border-line bg-surface-2 p-4">
                <label class="flex items-center gap-3 cursor-pointer self-start">
                  <input v-model="scanForm.lunchBreak" type="checkbox" class="h-4 w-4 accent-primary">
                  <span class="text-sm font-semibold">{{ $t('scan_settings.lunch_break') }}</span>
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div class="flex flex-col gap-1.5">
                    <label for="scan-lunch-start" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('scan_settings.lunch_start') }}</label>
                    <input id="scan-lunch-start" v-model="scanForm.lunchStart" type="time" required class="input-field tnum w-full" :disabled="!scanForm.lunchBreak">
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label for="scan-lunch-end" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('scan_settings.lunch_end') }}</label>
                    <input id="scan-lunch-end" v-model="scanForm.lunchEnd" type="time" required class="input-field tnum w-full" :disabled="!scanForm.lunchBreak">
                  </div>
                </div>
                <p class="text-xs text-ink-subtle">{{ $t('scan_settings.lunch_hint') }}</p>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label for="scan-duplicate" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('scan_settings.duplicate_seconds') }}</label>
                  <input id="scan-duplicate" v-model.number="scanForm.duplicateSeconds" type="number" min="5" max="3600" step="1" required class="input-field tnum w-full">
                  <p class="text-xs text-ink-subtle">{{ $t('scan_settings.duplicate_hint') }}</p>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label for="scan-min-stay" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('scan_settings.min_stay_minutes') }}</label>
                  <input id="scan-min-stay" v-model.number="scanForm.minStayMinutes" type="number" min="0" max="600" step="1" required class="input-field tnum w-full">
                  <p class="text-xs text-ink-subtle">{{ $t('scan_settings.min_stay_hint') }}</p>
                </div>
              </div>

              <p v-if="scanError" role="alert" class="text-sm text-danger">{{ scanError }}</p>
            </div>
          </section>

          <!-- Day-off reminder to everyone: title, then the switch and time on one row -->
          <section class="panel p-5 flex flex-col gap-4" aria-labelledby="holiday-reminder-title">
            <div>
              <h2 id="holiday-reminder-title" class="text-base font-bold text-ink">{{ $t('holiday_reminder.title') }}</h2>
              <p class="text-sm text-ink-muted mt-1">{{ $t('holiday_reminder.subtitle') }}</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <label class="flex items-center gap-3 cursor-pointer h-10">
                <input v-model="holidayForm.enabled" type="checkbox" class="h-4 w-4 accent-primary">
                <span class="text-sm font-semibold">{{ $t('holiday_reminder.enabled') }}</span>
              </label>
              <div class="flex flex-col gap-1.5">
                <label for="holiday-time" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('holiday_reminder.send_time') }}</label>
                <input id="holiday-time" v-model="holidayForm.sendTime" type="time" required class="input-field tnum w-full" :disabled="!holidayForm.enabled">
              </div>
            </div>
            <p v-if="holidayError" role="alert" class="text-sm text-danger">{{ holidayError }}</p>

            <!-- The tab's one Save (all three boxes) closes the last box -->
            <div class="flex flex-wrap items-center justify-end gap-3">
              <button type="submit" :disabled="savingAttendance" class="btn-primary">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
                {{ savingAttendance ? $t('common.saving') : $t('settings.save') }}
              </button>
            </div>
          </section>
        </div>
      </form>

      <!-- Automatic fee reminders -->
      <section v-show="activeTab === 'fees'" id="panel-fees" role="tabpanel" aria-labelledby="tab-fees" class="panel p-6 max-w-3xl flex flex-col gap-5">
        <p class="text-sm text-ink-muted">{{ $t('fee_reminders.subtitle') }}</p>

        <form class="flex flex-col gap-5" @submit.prevent="handleFeeRemindersSave">
          <label class="flex items-center gap-3 cursor-pointer self-start">
            <input v-model="feeForm.enabled" type="checkbox" class="h-4 w-4 accent-primary">
            <span class="text-sm font-semibold">{{ $t('fee_reminders.enabled') }}</span>
          </label>

          <fieldset class="grid grid-cols-1 sm:grid-cols-2 gap-4" :disabled="!feeForm.enabled">
            <div class="flex flex-col gap-1.5">
              <label for="fr-before" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('fee_reminders.days_before') }}</label>
              <input id="fr-before" v-model.number="feeForm.daysBefore" type="number" min="0" max="60" required class="input-field tnum w-32">
              <p class="text-xs text-ink-subtle">{{ $t('fee_reminders.days_before_hint') }}</p>
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="fr-time" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('fee_reminders.send_time') }}</label>
              <input id="fr-time" v-model="feeForm.sendTime" type="time" required class="input-field tnum w-40">
              <p class="text-xs text-ink-subtle">{{ $t('auto_absence.cutoff_hint') }}</p>
            </div>
            <FormField class="flex flex-col gap-1.5" :label="$t('fee_reminders.repeat_every')" required for="fr-repeat">
              <input id="fr-repeat" v-model.number="feeForm.repeatEveryDays" type="number" min="1" max="60" required class="input-field tnum w-32">
            </FormField>
            <div class="flex flex-col gap-1.5">
              <label for="fr-max" class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('fee_reminders.max_overdue') }}</label>
              <input id="fr-max" v-model.number="feeForm.maxOverdue" type="number" min="0" max="12" required class="input-field tnum w-32">
              <p class="text-xs text-ink-subtle">{{ $t('fee_reminders.max_overdue_hint') }}</p>
            </div>
          </fieldset>

          <p class="rounded-lg border border-line bg-surface-2 px-4 py-3 text-xs text-ink-muted">{{ $t('fee_reminders.rules') }}</p>

          <p v-if="feeError" role="alert" class="text-sm text-danger">{{ feeError }}</p>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <button v-if="canRunFeeReminders" type="button" class="btn-secondary" :disabled="runningFeeReminders || !feeRemindersOn" :title="feeRemindersOn ? undefined : $t('fee_reminders.save_first')" @click="handleRunFeeReminders">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              {{ runningFeeReminders ? $t('common.saving') : $t('auto_absence.run_now') }}
            </button>
            <button type="submit" :disabled="savingFee" class="btn-primary">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              {{ savingFee ? $t('common.saving') : $t('settings.save') }}
            </button>
          </div>
        </form>
      </section>

      <!-- Optional modules: one that is off leaves every portal's menus, pages and its API -->
      <form v-show="activeTab === 'modules'" id="panel-modules" role="tabpanel" aria-labelledby="tab-modules" class="panel p-6 max-w-3xl flex flex-col gap-5" @submit.prevent="handleModulesSave">
        <p class="text-sm text-ink-muted">{{ $t('modules_settings.subtitle') }}</p>

        <ul class="flex flex-col divide-y divide-line rounded-lg border border-line">
          <li v-for="key in MODULE_KEYS" :key="key" class="flex items-center justify-between gap-4 px-4 py-3">
            <div class="min-w-0">
              <p :id="`module-${key}`" class="text-sm font-semibold" :class="moduleLocked(key) ? 'text-ink-subtle' : 'text-ink'">{{ $t(`modules_settings.names.${key}`) }}</p>
              <p class="text-xs text-ink-muted mt-0.5">{{ $t(`modules_settings.desc.${key}`) }}</p>
              <p v-if="moduleLocked(key)" class="text-xs text-warning mt-0.5">{{ $t('modules_settings.needs', { name: $t(`modules_settings.names.${MODULES[key].requires}`) }) }}</p>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="moduleForm[key] && !moduleLocked(key)"
              :aria-labelledby="`module-${key}`"
              :disabled="moduleLocked(key)"
              class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              :class="moduleForm[key] && !moduleLocked(key) ? 'bg-primary' : 'bg-line'"
              @click="moduleForm[key] = !moduleForm[key]"
            >
              <span class="inline-block h-5 w-5 rounded-full bg-surface shadow transition-transform" :class="moduleForm[key] && !moduleLocked(key) ? 'translate-x-5' : 'translate-x-0.5'" />
            </button>
          </li>
        </ul>

        <p class="rounded-lg border border-line bg-surface-2 px-4 py-3 text-xs text-ink-muted">{{ $t('modules_settings.note') }}</p>

        <p v-if="modulesError" role="alert" class="text-sm text-danger">{{ modulesError }}</p>

        <div class="flex flex-wrap items-center justify-end gap-3">
          <button type="submit" :disabled="savingModules || !modulesDirty" class="btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
            {{ savingModules ? $t('common.saving') : $t('settings.save') }}
          </button>
        </div>
      </form>

      <!-- Active term (read from the academic terms, managed on their own page) -->
      <section v-show="activeTab === 'term'" id="panel-term" role="tabpanel" aria-labelledby="tab-term" class="panel p-6 max-w-3xl flex flex-col gap-5">
        <dl v-if="activeTerm" class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="flex flex-col gap-0.5">
            <dt class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('settings.current_year') }}</dt>
            <dd class="text-base font-semibold tnum">{{ activeTerm.academicYear }}</dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('settings.active_term') }}</dt>
            <dd class="text-base font-semibold">{{ termName(activeTerm) }}</dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('settings_ui.term_dates') }}</dt>
            <dd class="text-base font-semibold tnum">{{ f.date(activeTerm.startDate) }} – {{ f.date(activeTerm.endDate) }}</dd>
          </div>
        </dl>
        <p v-else class="rounded-lg border border-warning-line bg-warning-soft text-warning px-4 py-3 text-sm">{{ $t('settings_ui.no_active_term') }}</p>

        <div class="flex justify-end">
          <NuxtLink to="/admin/settings/academic-terms" class="btn-secondary">
            {{ $t('settings_ui.manage_terms') }}
          </NuxtLink>
        </div>
      </section>

      <!-- Database Backup & Safety -->
      <section v-show="activeTab === 'backup'" id="panel-backup" role="tabpanel" aria-labelledby="tab-backup" class="panel p-6 max-w-4xl flex flex-col gap-5">
        <div>
          <h2 class="text-base font-bold text-ink">{{ $t('database_backup.title') }}</h2>
          <p class="text-sm text-ink-muted">{{ $t('database_backup.subtitle') }}</p>
        </div>

        <!-- Schedule & Retention Info Banner -->
        <div class="rounded-xl border border-line bg-surface-2 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="flex items-start gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-primary shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <div>
              <p class="text-xs font-bold text-ink">{{ $t('database_backup.retention_policy') }}</p>
              <p class="text-xs text-ink-muted mt-0.5 leading-relaxed">{{ $t('database_backup.schedule_info') }}</p>
            </div>
          </div>
          <button
            type="button"
            class="btn-primary shrink-0"
            :disabled="runningBackup"
            @click="handleRunBackup"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
            </svg>
            <span v-if="runningBackup">{{ $t('database_backup.backing_up') }}</span>
            <span v-else>{{ $t('database_backup.backup_now_btn') }}</span>
          </button>
        </div>

        <p v-if="backupError" role="alert" class="text-sm text-danger">{{ backupError }}</p>
        <p v-if="backupSuccess" role="status" class="text-sm text-success">{{ backupSuccess }}</p>

        <!-- Stored Archives Table -->
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('database_backup.file_list_title') }}</h3>
            <span class="text-xs text-ink-subtle tnum">{{ backups.length }} {{ $t('database_backup.total_archives') }}</span>
          </div>

          <div v-if="loadingBackups" class="py-8 text-center text-xs text-ink-subtle">
            {{ $t('common.loading') }}
          </div>

          <div v-else-if="!backups.length" class="rounded-xl border border-line">
            <EmptyState :title="$t('database_backup.no_backups')" size="sm" />
          </div>

          <div v-else class="overflow-x-auto border border-line rounded-xl">
            <table class="w-full text-left text-xs">
              <thead class="bg-surface-2 border-b border-line text-ink-muted font-semibold">
                <tr>
                  <th class="py-2.5 px-4">{{ $t('database_backup.col_file') }}</th>
                  <th class="py-2.5 px-4">{{ $t('database_backup.col_size') }}</th>
                  <th class="py-2.5 px-4">{{ $t('database_backup.col_date') }}</th>
                  <th class="py-2.5 px-4 text-right">{{ $t('database_backup.col_actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-for="b in backups" :key="b.fileName" class="hover:bg-surface-2/60 transition-colors">
                  <td class="py-2.5 px-4 tnum font-medium text-ink flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-ink-muted shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                    </svg>
                    <span>{{ b.fileName }}</span>
                  </td>
                  <td class="py-2.5 px-4 text-ink-muted tnum">{{ b.sizeKb }} KB</td>
                  <td class="py-2.5 px-4 text-ink-muted tnum">{{ formatBackupDate(b.createdAt) }}</td>
                  <td class="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold"
                      @click="downloadBackup(b.fileName)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      <span>{{ $t('database_backup.download_btn') }}</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue';
import { useSettingsStore, HOLIDAY_REMINDER_DEFAULTS, ATTENDANCE_SCAN_DEFAULTS, type AttendanceScanSettings, type AutoAbsenceSettings, type FeeReminderSettings } from '../../../application/stores/settings';
import { useAuthStore } from '../../../application/stores/auth';
import { hasPermission } from '../../../components/layout/adminNav';
import { settingsRepository } from '../../../infrastructure/api/SettingsRepository';
import { academicsRepository, type AcademicTerm } from '../../../infrastructure/api/AcademicsRepository';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { useModulesStore } from '../../../application/stores/modules';
import { useToast } from '../../../composables/useToast';
import { MODULE_KEYS, MODULES, effectiveModules, type ModuleKey, type ModuleSettings } from '../../../domain/modules';

type TabId = 'school' | 'payment' | 'attendance' | 'fees' | 'term' | 'modules' | 'backup';
const TAB_IDS: TabId[] = ['school', 'payment', 'attendance', 'fees', 'term', 'modules', 'backup'];

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
useHead({ title: () => t('page_titles.settings') });

const route = useRoute();
const router = useRouter();
const settingsStore = useSettingsStore();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const f = useFormat();
const toast = useToast();

// The open tab lives in the URL (?tab=payment) so a refresh or a shared link keeps it.
const activeTab = ref<TabId>(TAB_IDS.includes(route.query.tab as TabId) ? (route.query.tab as TabId) : 'school');
const selectTab = (id: TabId) => {
  activeTab.value = id;
  router.replace({ query: { ...route.query, tab: id === 'school' ? undefined : id } });
  if (id === 'backup') loadBackups();
};

const schoolForm = reactive({ schoolNameEn: '', schoolNameLo: '', contactEmail: '', contactPhone: '' });
const terms = ref<AcademicTerm[]>([]);
const loading = ref(true);
const loadError = ref('');
const savingSchool = ref(false);
const saveError = ref('');

const activeTerm = computed(() => terms.value.find((term) => term.status === 'active') ?? null);
const termName = (term: AcademicTerm) => (locale.value === 'lo' ? term.termNameLo : term.termNameEn) || term.termNameEn;

const tabs = computed(() => [
  {
    id: 'school' as const,
    label: t('settings.school_info'),
  },
  {
    id: 'payment' as const,
    label: t('payment_info.title'),
  },
  {
    id: 'attendance' as const,
    label: t('auto_absence.title'),
  },
  {
    id: 'fees' as const,
    label: t('fee_reminders.title'),
  },
  {
    id: 'term' as const,
    label: t('settings.academic_settings'),
  },
  {
    id: 'modules' as const,
    label: t('modules_settings.title'),
  },
  {
    id: 'backup' as const,
    label: t('database_backup.tab_title'),
  },
]);

const load = async () => {
  loading.value = true;
  loadError.value = '';
  try {
    // Terms need academics.view; without it the school form must still work.
    const [, termList] = await Promise.all([
      settingsStore.loadSettings(),
      academicsRepository.getTerms().catch(() => [] as AcademicTerm[]),
    ]);
    terms.value = termList;
    Object.assign(schoolForm, settingsStore.schoolInfo);
    const pay = settingsStore.paymentInfo;
    Object.assign(paymentForm, {
      bankName: pay?.bankName ?? '',
      accountName: pay?.accountName ?? '',
      accountNumber: pay?.accountNumber ?? '',
      note: pay?.note ?? '',
    });
    qrUrl.value = pay?.qrUrl ?? '';
    lowBalanceInput.value = settingsStore.lowBalanceDefault ?? '';
    Object.assign(feeForm, settingsStore.feeReminders ?? FEE_DEFAULTS);
    const aa = settingsStore.autoAbsence;
    Object.assign(autoAbsenceForm, {
      enabled: aa?.enabled ?? false,
      cutoffTime: aa?.cutoffTime ?? '09:00',
      schoolDays: [...(aa?.schoolDays ?? [1, 2, 3, 4, 5])],
      notifyParents: aa?.notifyParents ?? true,
    });
    Object.assign(scanForm, ATTENDANCE_SCAN_DEFAULTS, settingsStore.attendanceScan ?? {});
    Object.assign(holidayForm, HOLIDAY_REMINDER_DEFAULTS, settingsStore.holidayReminder ?? {});
    Object.assign(moduleForm, effectiveModules(null), settingsStore.modules);
  } catch (err) {
    loadError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
};

onMounted(load);

const handleSchoolSave = async () => {
  savingSchool.value = true;
  saveError.value = '';
  try {
    await settingsStore.saveSchoolInfo({ ...schoolForm });
    toast.success(t('settings_ui.school_saved'));
  } catch (err) {
    saveError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    savingSchool.value = false;
  }
};

// ── Payment account ──
const mediaUrl = useMediaUrl();
const paymentForm = reactive({ bankName: '', accountName: '', accountNumber: '', note: '' });
const qrUrl = ref('');
const qrFile = ref<File | null>(null);
const qrPreview = computed(() => (qrFile.value ? URL.createObjectURL(qrFile.value) : mediaUrl(qrUrl.value)));
const savingPayment = ref(false);
const paymentSaved = ref(false);
const paymentError = ref('');

const onQrChange = (e: Event) => {
  qrFile.value = (e.target as HTMLInputElement).files?.[0] ?? null;
};
const removeQr = () => {
  qrFile.value = null;
  qrUrl.value = '';
};

const handlePaymentSave = async () => {
  savingPayment.value = true;
  paymentSaved.value = false;
  paymentError.value = '';
  try {
    if (qrFile.value) {
      qrUrl.value = await settingsRepository.uploadPaymentQr(qrFile.value);
      qrFile.value = null;
    }
    await settingsStore.savePaymentInfo({
      bankName: paymentForm.bankName,
      accountName: paymentForm.accountName,
      accountNumber: paymentForm.accountNumber,
      ...(paymentForm.note.trim() ? { note: paymentForm.note.trim() } : {}),
      ...(qrUrl.value ? { qrUrl: qrUrl.value } : {}),
    });
    paymentSaved.value = true;
  } catch (err) {
    paymentError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    savingPayment.value = false;
  }
};

// ── Modules ──
const modulesStore = useModulesStore();
// The switches as saved: shops keeps its own setting while the wallet is off, and is back when the wallet is.
const moduleForm = reactive<ModuleSettings>(effectiveModules(null));
// A module that needs another (shops needs wallet) cannot be on while that one is off.
const moduleLocked = (key: ModuleKey) => {
  const req = MODULES[key].requires;
  return Boolean(req && !moduleForm[req]);
};
const modulesDirty = computed(() => MODULE_KEYS.some((k) => moduleForm[k] !== (settingsStore.modules[k] !== false)));
const savingModules = ref(false);
const modulesError = ref('');

const handleModulesSave = async () => {
  savingModules.value = true;
  modulesError.value = '';
  try {
    const modules = { ...moduleForm };
    await settingsStore.saveModules(modules);
    // Menus and pages follow at once, without signing in again.
    modulesStore.set(modules);
    toast.success(t('common.saved'));
  } catch (err) {
    modulesError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    savingModules.value = false;
  }
};

// ── Fee reminders ──
const FEE_DEFAULTS: FeeReminderSettings = { enabled: false, daysBefore: 3, repeatEveryDays: 7, maxOverdue: 3, sendTime: '08:00' };
const feeForm = reactive<FeeReminderSettings>({ ...FEE_DEFAULTS });
const feeRemindersOn = computed(() => Boolean(settingsStore.feeReminders && settingsStore.feeReminders.enabled));
const canRunFeeReminders = computed(() => hasPermission(authStore.permissions, 'fees.manage'));
const savingFee = ref(false);
const feeError = ref('');
const runningFeeReminders = ref(false);

const handleFeeRemindersSave = async () => {
  savingFee.value = true;
  feeError.value = '';
  try {
    await settingsStore.saveFeeReminders({ ...feeForm });
    toast.success(t('auto_absence.saved'));
  } catch (err) {
    feeError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    savingFee.value = false;
  }
};

const handleRunFeeReminders = async () => {
  runningFeeReminders.value = true;
  feeError.value = '';
  try {
    const result = await settingsRepository.runFeeReminders();
    toast.success(t('fee_reminders.run_done', { before: result.before, overdue: result.overdue }));
  } catch (err) {
    feeError.value = getErrorMessage(err);
  } finally {
    runningFeeReminders.value = false;
  }
};

// ── Low balance alert default ──
const lowBalanceInput = ref<number | ''>('');
const savingLowBalance = ref(false);
const lowBalanceSaved = ref(false);
const lowBalanceError = ref('');

const handleLowBalanceSave = async () => {
  savingLowBalance.value = true;
  lowBalanceSaved.value = false;
  lowBalanceError.value = '';
  try {
    const value = typeof lowBalanceInput.value === 'number' && lowBalanceInput.value > 0 ? Math.round(lowBalanceInput.value) : null;
    await settingsStore.saveLowBalanceDefault(value);
    lowBalanceSaved.value = true;
  } catch (err) {
    lowBalanceError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    savingLowBalance.value = false;
  }
};

const handlePaymentTabSave = async () => {
  await Promise.all([handlePaymentSave(), handleLowBalanceSave()]);
  if (paymentSaved.value && lowBalanceSaved.value) toast.success(t('payment_info.saved'));
};

// ── Day-off reminder ──
const holidayForm = reactive({ ...HOLIDAY_REMINDER_DEFAULTS });
const holidayError = ref('');

// Each part saves on its own and reports its own error; true when it saved.
const saveHolidayReminder = async () => {
  holidayError.value = '';
  try {
    await settingsStore.saveHolidayReminder({ enabled: holidayForm.enabled, sendTime: holidayForm.sendTime });
    return true;
  } catch (err) {
    holidayError.value = getErrorMessage(err, t('settings_ui.save_error'));
    return false;
  }
};

// ── Gate scans ──
const scanForm = reactive<AttendanceScanSettings>({ ...ATTENDANCE_SCAN_DEFAULTS });
const scanError = ref('');

const saveScanSettings = async () => {
  scanError.value = '';
  if (scanForm.schoolStart >= scanForm.schoolEnd) {
    scanError.value = t('scan_settings.end_before_start');
    return false;
  }
  if (scanForm.lunchBreak && !(scanForm.schoolStart < scanForm.lunchStart && scanForm.lunchStart < scanForm.lunchEnd && scanForm.lunchEnd < scanForm.schoolEnd)) {
    scanError.value = t('scan_settings.lunch_outside');
    return false;
  }
  try {
    await settingsStore.saveAttendanceScan({
      duplicateSeconds: Math.round(Number(scanForm.duplicateSeconds)),
      minStayMinutes: Math.round(Number(scanForm.minStayMinutes)),
      schoolStart: scanForm.schoolStart,
      schoolEnd: scanForm.schoolEnd,
      lunchBreak: scanForm.lunchBreak,
      lunchStart: scanForm.lunchStart,
      lunchEnd: scanForm.lunchEnd,
    });
    return true;
  } catch (err) {
    scanError.value = getErrorMessage(err, t('settings_ui.save_error'));
    return false;
  }
};

// ── Automatic absence ──
// Monday first, as on a school timetable; 0 = Sunday.
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const canRunAutoAbsence = computed(() => hasPermission(authStore.permissions, 'attendance.manage'));
const autoAbsenceForm = reactive<AutoAbsenceSettings>({ enabled: false, cutoffTime: '09:00', schoolDays: [1, 2, 3, 4, 5], notifyParents: true });
const autoAbsenceError = ref('');
const runningAutoAbsence = ref(false);

const saveAutoAbsence = async () => {
  autoAbsenceError.value = '';
  try {
    await settingsStore.saveAutoAbsence({ ...autoAbsenceForm, schoolDays: [...autoAbsenceForm.schoolDays].sort() });
    return true;
  } catch (err) {
    autoAbsenceError.value = getErrorMessage(err, t('settings_ui.save_error'));
    return false;
  }
};

// The attendance tab's one Save: all three parts, side by side. A part that fails
// shows its error in its own box; the others are still saved.
const savingAttendance = ref(false);
const handleAttendanceSave = async () => {
  savingAttendance.value = true;
  try {
    const results = await Promise.all([saveHolidayReminder(), saveAutoAbsence(), saveScanSettings()]);
    if (results.every(Boolean)) {
      toast.success(t('common.saved'));
    }
  } finally {
    savingAttendance.value = false;
  }
};

const handleRunAutoAbsence = async () => {
  runningAutoAbsence.value = true;
  autoAbsenceError.value = '';
  try {
    const result = await settingsRepository.runAutoAbsence();
    if (result.ran) toast.success(t('auto_absence.run_done', { marked: result.marked, notified: result.notified }));
    else toast.info(t(`auto_absence.run_skipped_${result.reason}`));
  } catch (err) {
    autoAbsenceError.value = getErrorMessage(err);
  } finally {
    runningAutoAbsence.value = false;
  }
};

// ── Database Backup State & Handlers ──
interface BackupItem {
  fileName: string;
  sizeKb: number;
  sizeBytes: number;
  createdAt: string;
}

const backups = ref<BackupItem[]>([]);
const loadingBackups = ref(false);
const runningBackup = ref(false);
const backupError = ref('');
const backupSuccess = ref('');

const formatBackupDate = (iso: string) => {
  if (!iso) return '';
  return new Date(iso).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const loadBackups = async () => {
  loadingBackups.value = true;
  backupError.value = '';
  try {
    const res = await useApiClient()<any>('/settings/backups');
    backups.value = res.data?.backups || [];
  } catch (err) {
    backupError.value = getErrorMessage(err, t('common.error'));
  } finally {
    loadingBackups.value = false;
  }
};

const handleRunBackup = async () => {
  runningBackup.value = true;
  backupError.value = '';
  backupSuccess.value = '';
  try {
    const res = await useApiClient()<any>('/settings/backups/run', { method: 'POST' });
    backupSuccess.value = `${t('database_backup.backup_success')}: ${res.data?.fileName} (${res.data?.sizeKb} KB)`;
    await loadBackups();
  } catch (err) {
    backupError.value = getErrorMessage(err, t('common.error'));
  } finally {
    runningBackup.value = false;
  }
};

const downloadBackup = async (fileName: string) => {
  backupError.value = '';
  try {
    const token = authStore.token || useCookie('auth_token').value;
    const res = await fetch(`${config.public.apiBaseUrl}/settings/backups/${fileName}/download`, {
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    backupError.value = getErrorMessage(err, t('common.error'));
  }
};

onMounted(() => {
  if (activeTab.value === 'backup') {
    loadBackups();
  }
});
</script>
