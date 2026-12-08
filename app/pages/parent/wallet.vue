<template>
  <div class="flex flex-col gap-4 lg:gap-6">
    <PageHeader :title="$t('parentPortal.childs_wallet')" />

    <p v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ loadError }}</p>

    <LoadingSpinner v-if="loading" />

    <p v-else-if="!parentStore.children.length" class="panel p-12 text-center text-sm text-ink-subtle">
      {{ $t('parentPortal.please_select_child') }}
    </p>

    <template v-else>
      <!-- One balance card per child, like accounts in a bank app. Phones/tablets: swipe sideways
           (the card in the middle is the one shown below); computers: side by side, click to pick. -->
      <div
        ref="scroller"
        class="scrollbar-none flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:overflow-visible"
        :class="multi ? 'lg:grid lg:grid-cols-3' : ''"
        @scroll.passive="onScroll"
      >
        <section
          v-for="child in parentStore.children"
          :key="child.studentId"
          :data-child="child.studentId"
          class="relative overflow-hidden rounded-2xl bg-primary text-white p-5 lg:p-6 shadow-lg snap-center shrink-0 transition-opacity"
          :class="[
            multi ? 'w-[88%] sm:w-[70%] lg:w-auto' : 'w-full',
            multi && child.studentId !== selectedChildId ? 'lg:opacity-60 lg:hover:opacity-90 lg:cursor-pointer' : '',
            multi && child.studentId === selectedChildId ? 'lg:ring-4 lg:ring-primary/25' : '',
          ]"
          :aria-current="child.studentId === selectedChildId ? 'true' : undefined"
          @click="onCardClick(child.studentId)"
        >
          <div class="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" aria-hidden="true" />
          <div class="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/5" aria-hidden="true" />

          <div class="relative flex flex-col gap-4" :class="multi ? '' : 'lg:flex-row lg:items-end lg:justify-between'">
            <div class="min-w-0">
              <div class="flex items-center gap-2.5">
                <PersonAvatar :name="personName(child)" :photo-url="child.photoUrl" size="sm" class="ring-2 ring-white/30" />
                <div class="min-w-0">
                  <p class="text-sm font-semibold truncate">{{ personName(child) }}</p>
                  <p v-if="childClass(child)" class="text-[11px] text-white/75 truncate">{{ childClass(child) }}</p>
                </div>
              </div>
              <p class="mt-3 text-xs font-medium text-white/80">{{ $t('parentPortal.current_balance') }}</p>
              <p class="mt-0.5 text-3xl sm:text-4xl font-bold tracking-tight tnum truncate">{{ walletOf(child.studentId) ? fmt.kip(walletOf(child.studentId)?.balance) : '…' }}</p>
              <span v-if="walletOf(child.studentId)?.frozen" class="mt-2 inline-flex rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{{ $t('pos.frozen') }}</span>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                class="flex-1 lg:flex-none min-w-0 inline-flex items-center justify-center gap-1.5 lg:gap-2 h-11 px-3 lg:px-5 rounded-xl whitespace-nowrap text-sm lg:text-base bg-white text-primary font-semibold shadow-sm hover:bg-white/90 disabled:opacity-60 transition-colors"
                :class="multi ? 'lg:flex-1' : ''"
                @click.stop="openTopUp(child.studentId)"
              >
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="ICON.plus" /></svg>
                {{ $t('parentPortal.top_up') }}
              </button>
              <button
                type="button"
                class="flex-1 lg:flex-none min-w-0 inline-flex items-center justify-center gap-1.5 lg:gap-2 h-11 px-3 lg:px-5 rounded-xl whitespace-nowrap text-sm lg:text-base border border-white/30 bg-white/10 text-white font-semibold hover:bg-white/20 transition-colors"
                :class="multi ? 'lg:flex-1' : ''"
                @click.stop="openLimitsFor(child.studentId)"
              >
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="ICON.sliders" /></svg>
                {{ $t('parentPortal.spending_limits') }}
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- Which card is shown: a dot per child (tap to jump); not needed side by side on computers -->
      <div v-if="multi" class="-mt-2 flex justify-center gap-1 lg:hidden" role="tablist" :aria-label="$t('parentPortal.select_child')">
        <button
          v-for="child in parentStore.children"
          :key="child.studentId"
          type="button"
          role="tab"
          :aria-selected="child.studentId === selectedChildId"
          :aria-label="personName(child)"
          class="h-6 min-w-6 inline-flex items-center justify-center"
          @click="goToChild(child.studentId)"
        >
          <span class="block h-2 rounded-full transition-all" :class="child.studentId === selectedChildId ? 'w-5 bg-primary' : 'w-2 bg-line-strong'" />
        </button>
      </div>

      <!-- Requests · History · Cards: tabs right under the balance, on the left -->
      <div class="flex flex-col gap-4">
        <TabBar v-model="tab" :tabs="tabs" />

        <!-- Top-up requests -->
        <section
          v-if="tab === 'requests'"
          id="wallet-panel-requests"
          role="tabpanel"
          :aria-label="$t('parent_wallet.requests')"
          class="panel overflow-hidden"
        >
          <LoadingSpinner v-if="reqList.loading.value && !reqList.rows.value.length" size="sm" padding="py-10" />
          <EmptyState v-else-if="!reqList.rows.value.length" :title="$t('parent_wallet.no_requests')" size="sm" />
          <div v-else-if="!isApp" class="overflow-x-auto">
            <table class="data-table w-full">
              <thead>
                <tr>
                  <th class="w-10 text-center">#</th>
                  <th>{{ $t('topups.col_requested') }}</th>
                  <th>{{ $t('topups.col_method') }}</th>
                  <th class="text-right">{{ $t('topups.col_amount') }}</th>
                  <th>{{ $t('common.status') }}</th>
                  <th>{{ $t('topups.col_reason') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(req, i) in reqList.rows.value" :key="req.requestId">
                  <td class="text-center tnum text-ink-subtle text-xs">{{ reqList.rowOffset.value + i + 1 }}</td>
                  <td class="text-sm tnum text-ink whitespace-nowrap">{{ fmt.dateTime(req.requestedAt) }}</td>
                  <td class="text-sm text-ink-muted whitespace-nowrap">{{ $t(`topups.method.${req.method}`) }}</td>
                  <td class="text-right text-sm font-semibold tnum text-ink whitespace-nowrap">{{ fmt.kip(req.amount) }}</td>
                  <td><span :class="STATUS_BADGE[req.status]">{{ $t(`parentPortal.${req.status}`) }}</span></td>
                  <td class="text-sm" :class="req.status === 'rejected' && req.rejectReason ? 'text-danger' : 'text-ink-subtle'">{{ req.status === 'rejected' && req.rejectReason ? req.rejectReason : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul v-else class="divide-y divide-line">
            <li v-for="req in reqList.rows.value" :key="req.requestId" class="flex items-start gap-3 px-4 py-3">
              <span class="h-10 w-10 shrink-0 rounded-full grid place-items-center" :class="REQUEST_STYLE[req.status].tile">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="REQUEST_STYLE[req.status].icon" /></svg>
              </span>
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-ink tnum">{{ fmt.kip(req.amount) }}</p>
                <p class="text-xs text-ink-subtle">{{ fmt.dateTime(req.requestedAt) }} · {{ $t(`topups.method.${req.method}`) }}</p>
                <p v-if="req.status === 'rejected' && req.rejectReason" class="mt-1 text-xs text-danger">
                  {{ $t('parent_wallet.reason', { reason: req.rejectReason }) }}
                </p>
              </div>
              <span :class="['shrink-0', STATUS_BADGE[req.status]]">{{ $t(`parentPortal.${req.status}`) }}</span>
            </li>
          </ul>
          <PagedListFooter :list="reqList" />
        </section>

        <!-- Transaction history -->
        <section
          v-else-if="tab === 'history'"
          id="wallet-panel-history"
          role="tabpanel"
          :aria-label="$t('parentPortal.recent_transactions')"
          class="panel overflow-hidden"
        >
          <LoadingSpinner v-if="txList.loading.value && !txList.rows.value.length" size="sm" padding="py-10" />
          <EmptyState v-else-if="!txList.rows.value.length" :title="$t('parentPortal.no_transactions')" size="sm" />
          <div v-else-if="!isApp" class="overflow-x-auto">
            <table class="data-table w-full">
              <thead>
                <tr>
                  <th class="w-10 text-center">#</th>
                  <th>{{ $t('common.date') }}</th>
                  <th>{{ $t('parent_wallet.col_item') }}</th>
                  <th>{{ $t('parent_wallet.col_type') }}</th>
                  <th class="text-right">{{ $t('common.amount') }}</th>
                  <th class="text-right whitespace-nowrap">{{ $t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(tx, i) in txList.rows.value" :key="tx.transactionId">
                  <td class="text-center tnum text-ink-subtle text-xs">{{ txList.rowOffset.value + i + 1 }}</td>
                  <td class="text-sm tnum text-ink whitespace-nowrap">{{ fmt.dateTime(tx.createdAt) }}</td>
                  <td class="text-sm font-semibold text-ink">{{ txTitle(tx) }}</td>
                  <td class="text-sm">
                    <span class="inline-flex items-center gap-2 text-ink-muted whitespace-nowrap">
                      <span class="h-6 w-6 shrink-0 rounded-full grid place-items-center" :class="TX_STYLE[tx.transactionType].tile">
                        <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="TX_STYLE[tx.transactionType].icon" /></svg>
                      </span>
                      {{ $t(`parent_wallet.tx_${tx.transactionType}`) }}
                      <span v-if="tx.refund" class="badge-neutral">{{ $t('wallets_admin.refunded') }}</span>
                    </span>
                  </td>
                  <td class="text-right text-sm font-bold tnum whitespace-nowrap" :class="tx.transactionType === 'purchase' ? 'text-danger' : 'text-success'">
                    {{ tx.transactionType === 'purchase' ? '−' : '+' }}{{ fmt.kip(tx.amount) }}
                  </td>
                  <td class="text-right">
                    <NuxtLink v-if="tx.transactionType === 'top_up'" :to="`/parent/receipt/topup/${tx.transactionId}`" class="text-xs font-semibold text-primary hover:underline whitespace-nowrap">
                      {{ $t('receipt.view') }}
                    </NuxtLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul v-else class="divide-y divide-line">
            <li v-for="tx in txList.rows.value" :key="tx.transactionId" class="flex items-center gap-3 px-4 py-3">
              <span class="h-10 w-10 shrink-0 rounded-full grid place-items-center" :class="TX_STYLE[tx.transactionType].tile">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="TX_STYLE[tx.transactionType].icon" /></svg>
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink truncate">{{ txTitle(tx) }}</p>
                <p class="text-xs text-ink-subtle truncate">
                  <template v-if="txDetail(tx) !== '—'">{{ $t(`parent_wallet.tx_${tx.transactionType}`) }} · </template>{{ fmt.dateTime(tx.createdAt) }}
                </p>
              </div>
              <div class="shrink-0 flex flex-col items-end gap-0.5">
                <p class="text-sm font-bold tnum" :class="tx.transactionType === 'purchase' ? 'text-danger' : 'text-success'">
                  {{ tx.transactionType === 'purchase' ? '−' : '+' }}{{ fmt.kip(tx.amount) }}
                </p>
                <span v-if="tx.refund" class="badge-neutral">{{ $t('wallets_admin.refunded') }}</span>
                <NuxtLink v-if="tx.transactionType === 'top_up'" :to="`/parent/receipt/topup/${tx.transactionId}`" class="text-xs text-primary hover:underline">
                  {{ $t('receipt.view') }}
                </NuxtLink>
              </div>
            </li>
          </ul>
          <PagedListFooter :list="txList" />
        </section>

        <!-- Student cards: a lost card is blocked at once -->
        <section
          v-else
          id="wallet-panel-cards"
          role="tabpanel"
          :aria-label="$t('parent_cards.title')"
          class="panel overflow-hidden"
        >
          <p class="flex gap-2 px-4 py-3 text-xs text-ink-muted bg-surface-2 border-b border-line">
            <svg class="h-4 w-4 shrink-0 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="ICON.info" /></svg>
            {{ $t('parent_cards.subtitle') }}
          </p>
          <EmptyState v-if="!cards.length" :title="$t('parent_cards.empty')" size="sm" />
          <div v-else-if="!isApp" class="overflow-x-auto">
            <table class="data-table w-full">
              <thead>
                <tr>
                  <th class="w-10 text-center">#</th>
                  <th>{{ $t('parent_cards.col_uid') }}</th>
                  <th>{{ $t('common.status') }}</th>
                  <th>{{ $t('parent_cards.col_issued') }}</th>
                  <th>{{ $t('parent_cards.col_expires') }}</th>
                  <th class="text-right whitespace-nowrap">{{ $t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(card, i) in cards" :key="card.cardId">
                  <td class="text-center tnum text-ink-subtle text-xs">{{ i + 1 }}</td>
                  <td class="text-sm font-semibold font-mono tnum text-ink">{{ card.cardUid }}</td>
                  <td><span :class="CARD_BADGE[card.status]">{{ $t(`parent_cards.status_${card.status}`) }}</span></td>
                  <td class="text-sm tnum text-ink-muted whitespace-nowrap">{{ fmt.date(card.issuedDate) }}</td>
                  <td class="text-sm tnum text-ink-muted whitespace-nowrap">{{ card.expiredDate ? fmt.date(card.expiredDate) : '—' }}</td>
                  <td class="text-right">
                    <button v-if="card.status === 'active'" type="button" class="btn-danger !min-h-8 !px-3 text-xs" @click="reportLost(card)">
                      {{ $t('parent_cards.report_lost') }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul v-else class="divide-y divide-line">
            <li v-for="card in cards" :key="card.cardId" class="flex items-center gap-3 px-4 py-3">
              <ValueTile size="sm" :tone="card.status === 'active' ? 'primary' : 'neutral'">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="ICON.card" /></svg>
              </ValueTile>
              <div class="min-w-0 flex-1">
                <p class="flex items-center gap-2 font-semibold font-mono tnum text-ink">
                  <span class="truncate">{{ card.cardUid }}</span>
                  <span :class="['shrink-0 font-sans', CARD_BADGE[card.status]]">{{ $t(`parent_cards.status_${card.status}`) }}</span>
                </p>
                <p class="text-xs text-ink-subtle">
                  {{ $t('parent_cards.issued', { date: fmt.date(card.issuedDate) }) }}
                  <template v-if="card.expiredDate"> · {{ $t('parent_cards.expires', { date: fmt.date(card.expiredDate) }) }}</template>
                </p>
              </div>
              <button v-if="card.status === 'active'" type="button" class="btn-danger min-h-9 px-3 shrink-0" @click="reportLost(card)">
                {{ $t('parent_cards.report_lost') }}
              </button>
            </li>
          </ul>
        </section>
      </div>
    </template>

    <!-- Top-up request -->
    <!-- For the child whose card's button was pressed: their name under the title, no picker -->
    <AppModal v-model:open="topUp.open" :title="$t('parentPortal.request_top_up')" :subtitle="multi ? topUpChildName : undefined">
      <!-- Method: underlined tabs, the same as the page's tabs. Below lg the rest is tighter: bank details in one compact row with a small QR. -->
      <form id="topup-form" class="flex flex-col gap-3 lg:gap-4" @submit.prevent="submitTopUp">
        <TabBar v-model="topUp.method" :tabs="methodTabs" :aria-label="$t('parentPortal.top_up_method')" />

        <!-- Where to transfer -->
        <template v-if="topUp.method === 'mobile_banking'">
          <div v-if="paymentInfo" class="rounded-xl border border-line bg-surface-sunken p-3 lg:p-4 flex gap-3 lg:gap-4 items-start">
            <div class="flex-1 min-w-0 flex flex-col gap-0.5 lg:gap-1.5">
              <span class="text-[11px] lg:text-xs font-bold text-primary uppercase tracking-wider">{{ $t('parent_wallet.pay_to') }}</span>
              <p class="font-bold text-ink text-sm lg:text-base truncate">
                {{ paymentInfo.bankName }}<span class="lg:hidden font-normal text-ink-muted"> · {{ paymentInfo.accountName }}</span>
              </p>
              <p class="hidden lg:block text-sm text-ink-muted">{{ paymentInfo.accountName }}</p>
              <div class="flex items-center gap-1.5 lg:gap-2 lg:mt-1">
                <span class="text-base lg:text-xl font-black font-mono tracking-wider text-ink truncate">{{ paymentInfo.accountNumber }}</span>
                <button
                  type="button"
                  class="btn-secondary !min-h-7 !py-1 !px-2 text-xs inline-flex items-center gap-1 shrink-0"
                  :class="copied ? '!bg-success-soft !text-success !border-success-line' : ''"
                  :aria-label="copied ? $t('parent_wallet.copied') : $t('parent_wallet.copy')"
                  @click="copyAccount"
                >
                  <svg v-if="!copied" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <svg v-else class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span class="hidden lg:inline">{{ copied ? $t('parent_wallet.copied') : $t('parent_wallet.copy') }}</span>
                </button>
              </div>
              <p v-if="paymentInfo.note" class="text-[11px] lg:text-xs text-ink-subtle lg:mt-1 line-clamp-2">{{ paymentInfo.note }}</p>
            </div>
            <div v-if="mediaUrl(paymentInfo.qrUrl)" class="flex flex-col items-center shrink-0">
              <img :src="mediaUrl(paymentInfo.qrUrl)!" :alt="$t('payment_info.qr')" class="w-20 h-20 lg:w-28 lg:h-28 rounded-lg border border-line bg-white object-contain shadow-sm p-1">
              <span class="hidden lg:block text-[10px] text-ink-subtle mt-1 font-medium">Scan to Pay</span>
            </div>
          </div>
          <p v-else class="rounded-lg border border-warning-line bg-warning-soft text-warning px-3 py-2.5 lg:px-4 lg:py-3 text-sm">{{ $t('parent_wallet.no_payment_info') }}</p>
        </template>
        <p v-else class="rounded-lg border border-line bg-surface-2 px-3 py-2.5 lg:px-4 lg:py-3 text-sm text-ink-muted">{{ $t('parent_wallet.cash_hint') }}</p>

        <!-- The amount is picked from fixed steps (no typing): one row of 5 -->
        <div role="radiogroup" :aria-label="$t('parentPortal.amount')" class="grid grid-cols-5 gap-1.5">
          <button
            v-for="amt in QUICK_AMOUNTS"
            :key="amt"
            type="button"
            role="radio"
            :aria-checked="topUp.amount === amt"
            class="min-h-9 px-0.5 text-sm rounded border transition-all font-semibold tnum whitespace-nowrap"
            :class="topUp.amount === amt ? 'bg-primary text-white border-primary shadow-sm' : 'bg-surface border-line hover:border-ink-subtle text-ink'"
            @click="topUp.amount = amt"
          >
            {{ fmt.number(amt) }}
          </button>
        </div>

        <!-- Slip: our own picker (the browser's "Choose File" is English-only) -->
        <div v-if="topUp.method === 'mobile_banking'" class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-ink-muted uppercase tracking-wider">{{ $t('parentPortal.upload_slip') }}</span>
          <ImagePickBox id="topup-slip" v-model="slipFile" :label="$t('parent_wallet.choose_slip')" required />
        </div>

        <p v-if="topUp.error" role="alert" class="text-sm text-danger">{{ topUp.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="topUp.saving" @click="topUp.open = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="topup-form" class="btn-primary" :disabled="topUp.saving || (topUp.method === 'mobile_banking' && !paymentInfo)">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ topUp.saving ? $t('common.saving') : $t('parentPortal.submit_request') }}
        </button>
      </template>
    </AppModal>

    <!-- Spending limits -->
    <AppModal v-model:open="limits.open" :title="$t('parentPortal.spending_limits')" :subtitle="multi ? selectedChildName : undefined" size="sm">
      <form id="limits-form" class="flex flex-col gap-3" @submit.prevent="saveLimits">
        <!-- Two fields per row; each label sits at the bottom of its cell so the inputs line up when a label wraps. -->
        <div class="grid grid-cols-2 gap-x-3 gap-y-4">
          <div v-for="field in LIMIT_FIELDS" :key="field.key" class="flex min-w-0 flex-col justify-end gap-1.5">
            <label :for="`limit-${field.key}`" class="text-xs font-semibold text-ink-muted">{{ $t(field.label) }}</label>
            <NumberInput :id="`limit-${field.key}`" v-model="limits.form[field.key]" min="0" class="input-field tnum min-w-0" :placeholder="$t(field.empty)" :aria-describedby="field.key === 'alertThreshold' ? 'limit-hint' : undefined" />
          </div>
        </div>
        <p id="limit-hint" class="text-xs text-ink-subtle">{{ $t('parent_wallet.low_balance_hint') }}</p>
        <p v-if="limits.error" role="alert" class="text-sm text-danger">{{ limits.error }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" :disabled="limits.saving" @click="limits.open = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="limits-form" class="btn-primary" :disabled="limits.saving">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          <template v-if="limits.saving">{{ $t('common.saving') }}</template><template v-else><span class="sm:hidden">{{ $t('common.save') }}</span><span class="hidden sm:inline">{{ $t('parentPortal.save_limits') }}</span></template>
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { usePagedList } from '../../composables/usePagedList';
import { useParentStore } from '../../application/stores/parent';
import { parentRepository } from '../../infrastructure/api/ParentRepository';
import type { TopUpRequest, WalletTransaction, StudentCard } from '../../domain/models/Finance';
import type { PaymentInfo } from '../../application/stores/settings';

definePageMeta({ layout: 'parent' });

const { t, locale } = useI18n();
const fmt = useFormat();
// Computers: tables; the phone app keeps the compact row lists.
const isApp = useAppMode();
const mediaUrl = useMediaUrl();
const dialog = useDialog();
const toast = useToast();
useHead({ title: () => `${t('parentPortal.childs_wallet')} — ${t('parentPortal.title')}` });

const STATUS_BADGE: Record<TopUpRequest['status'], string> = {
  pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger',
};
// Outline icon paths (24×24, stroke).
const ICON = {
  plus: 'M12 4.5v15m7.5-7.5h-15',
  sliders: 'M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75',
  arrowIn: 'M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3',
  bag: 'M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z',
  refund: 'M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3',
  clock: 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z',
  check: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  cross: 'M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  card: 'M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z',
  info: 'M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z',
};
// Quick amounts for a top-up (kip); the field label already says ₭.
const QUICK_AMOUNTS = [10000, 20000, 30000, 50000, 100000];
const TOPUP_METHODS = [
  { value: 'mobile_banking', label: 'parentPortal.method_mobile_banking' },
  { value: 'cash', label: 'parentPortal.method_cash' },
] as const;
const methodTabs = computed(() => TOPUP_METHODS.map((m) => ({ value: m.value as string, label: t(m.label) })));
const REQUEST_STYLE: Record<TopUpRequest['status'], { tile: string; icon: string }> = {
  pending: { tile: 'bg-warning-soft text-warning', icon: ICON.clock },
  approved: { tile: 'bg-success-soft text-success', icon: ICON.check },
  rejected: { tile: 'bg-danger-soft text-danger', icon: ICON.cross },
};
const TX_STYLE: Record<WalletTransaction['transactionType'], { tile: string; icon: string }> = {
  top_up: { tile: 'bg-success-soft text-success', icon: ICON.arrowIn },
  purchase: { tile: 'bg-danger-soft text-danger', icon: ICON.bag },
  refund: { tile: 'bg-primary-soft text-primary', icon: ICON.refund },
};
type LimitKey = 'dailyMax' | 'weeklyMax' | 'perTransactionMax' | 'alertThreshold';
// `empty` is what an unset value means: no cap for the limits, the school's default for the alert.
const LIMIT_FIELDS: { key: LimitKey; label: string; empty: string }[] = [
  { key: 'dailyMax', label: 'parentPortal.daily_max', empty: 'parentPortal.no_limit' },
  { key: 'weeklyMax', label: 'parentPortal.weekly_max', empty: 'parentPortal.no_limit' },
  { key: 'perTransactionMax', label: 'parentPortal.per_transaction_max', empty: 'parentPortal.no_limit' },
  { key: 'alertThreshold', label: 'parent_wallet.low_balance_alert', empty: 'parent_wallet.school_default' },
];

const parentStore = useParentStore();
const selectedChildId = ref<number | null>(null);
const paymentInfo = ref<PaymentInfo | null>(null);
const loading = ref(true);
const loadError = ref('');

const personName = (p: { fullNameEn: string; fullNameLo: string }) =>
  (locale.value === 'lo' ? p.fullNameLo : p.fullNameEn) || p.fullNameEn;
const selectedChildName = computed(() => {
  const child = parentStore.children.find((c) => c.studentId === selectedChildId.value);
  return child ? personName(child) : '';
});

const multi = computed(() => parentStore.children.length > 1);
const childClass = (c: { classStudents?: { class: { classNameEn: string; classNameLo: string } }[] }) => {
  const cls = c.classStudents?.[0]?.class;
  return cls ? personName({ fullNameEn: cls.classNameEn, fullNameLo: cls.classNameLo }) : '';
};

// Every child's balance for the cards. A child who was never topped up has no wallet yet:
// show it as empty, not missing. The shown child's card follows the store (refreshed after changes).
const wallets = reactive<Record<number, { balance: number; frozen: boolean }>>({});
const walletOf = (id: number) => (id === selectedChildId.value && parentStore.wallet
  ? { balance: Number(parentStore.wallet.balance ?? 0), frozen: parentStore.wallet.status === 'frozen' }
  : wallets[id]);
const loadAllWallets = () => Promise.all(parentStore.children.map(async (c) => {
  try {
    const res = await parentRepository.getChildWallet(c.studentId);
    wallets[c.studentId] = { balance: Number(res.data?.balance ?? 0), frozen: res.data?.status === 'frozen' };
  } catch {
    wallets[c.studentId] = { balance: 0, frozen: false };
  }
}));

// ── Swiping between children ──
const scroller = ref<HTMLElement | null>(null);
const cardEl = (id: number) => scroller.value?.querySelector<HTMLElement>(`[data-child="${id}"]`) ?? null;
let scrollTimer: ReturnType<typeof setTimeout> | undefined;
// When a swipe settles, the card nearest the middle becomes the shown child.
const onScroll = () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const box = scroller.value;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    const middle = box.scrollLeft + box.clientWidth / 2;
    let best: { id: number; d: number } | null = null;
    for (const c of parentStore.children) {
      const el = cardEl(c.studentId);
      if (!el) continue;
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - middle);
      if (!best || d < best.d) best = { id: c.studentId, d };
    }
    if (best) pickChild(best.id);
  }, 120);
};
const goToChild = (id: number) => {
  cardEl(id)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  return pickChild(id);
};
// Computers: click a card to pick it; phones: a tap on a side card brings it to the middle.
const onCardClick = (id: number) => {
  if (id !== selectedChildId.value) goToChild(id);
};
// Requests and history: pages of 20 on the web, 30 at a time as the app scrolls.
const reqList = usePagedList<TopUpRequest>((page, limit) => parentRepository.getTopUpRequestPage(selectedChildId.value!, { page, limit }));
const txList = usePagedList<WalletTransaction>((page, limit) => parentRepository.getChildTransactions(selectedChildId.value!, { page, limit }));
// Requests still waiting for the school, counted on the server (not just the page on screen).
const pendingCount = ref(0);
const loadPendingCount = async (studentId: number) => {
  const res = await parentRepository.getTopUpRequestPage(studentId, { page: 1, limit: 1, status: 'pending' });
  if (studentId === selectedChildId.value) pendingCount.value = res.total;
};

// The tab stays in the URL (?tab=) so Back and a reload keep it.
type WalletTab = 'requests' | 'history' | 'cards';
const route = useRoute();
const router = useRouter();
const TAB_KEYS: WalletTab[] = ['requests', 'history', 'cards'];
const tab = ref<WalletTab>(TAB_KEYS.includes(route.query.tab as WalletTab) ? (route.query.tab as WalletTab) : 'requests');
watch(tab, (v) => router.replace({ query: { ...route.query, tab: v } }));
const tabs = computed<{ value: WalletTab; label: string }[]>(() => [
  { value: 'requests', label: pendingCount.value ? `${t('parent_wallet.requests')} (${pendingCount.value})` : t('parent_wallet.requests') },
  { value: 'history', label: t('parentPortal.recent_transactions') },
  { value: 'cards', label: t('parent_cards.title') },
]);

let childLoad: Promise<void> = Promise.resolve();
const pickChild = (id: number) => {
  if (id === selectedChildId.value) return childLoad;
  // Keep the card on the last known balance while the next child's wallet loads.
  if (selectedChildId.value && parentStore.wallet) {
    wallets[selectedChildId.value] = { balance: Number(parentStore.wallet.balance ?? 0), frozen: parentStore.wallet.status === 'frozen' };
  }
  selectedChildId.value = id;
  childLoad = loadChild();
  return childLoad;
};

const txTitle = (tx: WalletTransaction) => {
  const detail = txDetail(tx);
  return detail === '—' ? t(`parent_wallet.tx_${tx.transactionType}`) : detail;
};

const txDetail = (tx: WalletTransaction) => {
  if (tx.shop) return personName({ fullNameEn: tx.shop.shopNameEn, fullNameLo: tx.shop.shopNameLo });
  return (locale.value === 'lo' ? tx.descriptionLo : tx.descriptionEn) || tx.descriptionEn || '—';
};

const loadChild = async () => {
  if (!selectedChildId.value) return;
  const studentId = selectedChildId.value;
  loadError.value = '';
  try {
    const [, , childCards] = await Promise.all([
      parentStore.fetchChildWallet(studentId),
      parentStore.fetchSpendingLimits(studentId),
      parentRepository.getChildCards(studentId),
      reqList.reload(),
      txList.reload(),
      loadPendingCount(studentId),
    ]);
    cards.value = childCards;
    const failed = reqList.error.value ?? txList.error.value;
    if (failed) loadError.value = getErrorMessage(failed);
  } catch (err) {
    loadError.value = getErrorMessage(err);
  }
};

onMounted(async () => {
  try {
    const [, info] = await Promise.all([parentStore.fetchChildren(), parentRepository.getPaymentInfo()]);
    paymentInfo.value = info;
    selectedChildId.value = parentStore.children[0]?.studentId ?? null;
    await Promise.all([loadAllWallets(), (childLoad = loadChild())]);
  } catch (err) {
    loadError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
});

// ── Top-up request ──
const topUp = reactive({ open: false, saving: false, error: '', method: 'mobile_banking', amount: 20000, studentId: null as number | null });
const slipFile = ref<File | null>(null);
const copied = ref(false);

const topUpChildName = computed(() => {
  const child = parentStore.children.find((c) => c.studentId === topUp.studentId);
  return child ? personName(child) : '';
});
const openTopUp = (studentId?: number) => {
  Object.assign(topUp, { open: true, saving: false, error: '', method: 'mobile_banking', amount: 20000, studentId: studentId ?? selectedChildId.value });
  slipFile.value = null;
};
const copyAccount = async () => {
  if (!paymentInfo.value) return;
  await navigator.clipboard.writeText(paymentInfo.value.accountNumber);
  copied.value = true;
  setTimeout(() => { copied.value = false; }, 2000);
};

const submitTopUp = async () => {
  const studentId = topUp.studentId ?? selectedChildId.value;
  if (!studentId) return;
  if (topUp.method === 'mobile_banking' && !slipFile.value) {
    topUp.error = t('parentPortal.slip_required');
    return;
  }
  topUp.saving = true;
  topUp.error = '';
  try {
    const slipUrl = topUp.method === 'mobile_banking' && slipFile.value
      ? (await parentStore.uploadSlip(slipFile.value)).data.url
      : undefined;
    await parentStore.requestTopUp({ studentId, amount: topUp.amount, method: topUp.method, slipUrl });
    topUp.open = false;
    tab.value = 'requests';
    // Show the child the request was for.
    if (studentId !== selectedChildId.value) await goToChild(studentId);
    else await Promise.all([reqList.reload(), loadPendingCount(studentId)]);
    toast.success(t('parent_wallet.request_sent'));
  } catch (err) {
    topUp.error = getErrorMessage(err);
  } finally {
    topUp.saving = false;
  }
};

// ── Cards ──
const cards = ref<StudentCard[]>([]);
const CARD_BADGE: Record<StudentCard['status'], string> = {
  active: 'badge-success', lost: 'badge-danger', deactivated: 'badge-neutral',
};

const reportLost = async (card: StudentCard) => {
  const studentId = selectedChildId.value;
  if (!studentId) return;
  const ok = await dialog.confirm({
    title: t('parent_cards.confirm_title'),
    message: t('parent_cards.confirm_msg', { uid: card.cardUid, name: selectedChildName.value }),
    confirmLabel: t('parent_cards.report_lost'),
    tone: 'danger',
    onConfirm: async () => {
      const updated = await parentRepository.reportCardLost(studentId, card.cardId);
      cards.value = cards.value.map((c) => (c.cardId === updated.cardId ? updated : c));
    },
  });
  if (ok) toast.success(t('parent_cards.reported'));
};

// ── Spending limits ──
const limits = reactive({
  open: false,
  saving: false,
  error: '',
  form: { dailyMax: null, weeklyMax: null, perTransactionMax: null, alertThreshold: null } as Record<LimitKey, number | null>,
});

// A card's own button: show that child first, then open their limits once loaded.
const openLimitsFor = async (studentId: number) => {
  if (studentId !== selectedChildId.value) await goToChild(studentId);
  else await childLoad;
  openLimits();
};
const openLimits = () => {
  const sl = parentStore.spendingLimits;
  for (const f of LIMIT_FIELDS) limits.form[f.key] = sl?.[f.key] ? Number(sl[f.key]) : null;
  Object.assign(limits, { open: true, saving: false, error: '' });
};

const saveLimits = async () => {
  if (!selectedChildId.value) return;
  limits.saving = true;
  limits.error = '';
  try {
    await parentStore.updateSpendingLimits(selectedChildId.value, {
      dailyMax: limits.form.dailyMax || null,
      weeklyMax: limits.form.weeklyMax || null,
      perTransactionMax: limits.form.perTransactionMax || null,
      alertThreshold: limits.form.alertThreshold || null,
    });
    await parentStore.fetchSpendingLimits(selectedChildId.value);
    limits.open = false;
    toast.success(t('parent_wallet.limits_saved'));
  } catch (err) {
    limits.error = getErrorMessage(err);
  } finally {
    limits.saving = false;
  }
};
</script>
