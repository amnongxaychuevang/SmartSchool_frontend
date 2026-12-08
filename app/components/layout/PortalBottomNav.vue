<template>
  <!-- Phones and small tablets: the parent/teacher portal works like an app, with a tab bar at the
       bottom (thumb reach) instead of a sidebar. The last tab opens every other page in a sheet. -->
  <nav
    class="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.06)]"
    :aria-label="$t('mobileNav.label')"
  >
    <div class="grid h-16 max-w-screen-md mx-auto" :style="{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="tab"
        :class="isActive(tab.to) ? 'tab-active' : ''"
        :aria-current="isActive(tab.to) ? 'page' : undefined"
      >
        <span class="relative inline-flex">
          <component :is="tab.icon" class="h-5 w-5 shrink-0" />
          <span v-if="tab.badge" class="badge">{{ tab.badge > 99 ? '99+' : tab.badge }}</span>
        </span>
        <span class="text-[11px] leading-tight truncate max-w-full">{{ tab.label }}</span>
      </NuxtLink>

      <button
        type="button"
        class="tab"
        :class="moreOpen || moreActive ? 'tab-active' : ''"
        :aria-expanded="moreOpen"
        aria-haspopup="dialog"
        @click="moreOpen = !moreOpen"
      >
        <span class="relative inline-flex">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <span v-if="moreBadge" class="badge">{{ moreBadge > 99 ? '99+' : moreBadge }}</span>
        </span>
        <span class="text-[11px] leading-tight truncate max-w-full">{{ $t('mobileNav.more') }}</span>
      </button>
    </div>
  </nav>

  <!-- "More": every other page of the portal, then account actions -->
  <Teleport to="body">
    <transition name="sheet-fade">
      <div v-if="moreOpen" class="lg:hidden fixed inset-0 z-[60] bg-black/40" @click="moreOpen = false" />
    </transition>
    <transition name="sheet-up">
      <div
        v-if="moreOpen"
        class="lg:hidden fixed inset-x-0 bottom-0 z-[61] max-h-[80vh] flex flex-col rounded-t-2xl border-t border-line bg-surface shadow-2xl pb-[env(safe-area-inset-bottom)]"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('mobileNav.all_menus')"
      >
        <div class="relative flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
          <span class="absolute left-1/2 -translate-x-1/2 top-1.5 h-1 w-10 rounded-full bg-line-strong" aria-hidden="true" />
          <h2 class="text-base font-semibold text-ink">{{ $t('mobileNav.all_menus') }}</h2>
          <button type="button" class="h-9 w-9 grid place-items-center rounded-lg text-ink-muted hover:bg-surface-2" :aria-label="$t('common.close')" @click="moreOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="overflow-y-auto px-3 pb-3">
          <div class="grid grid-cols-4 gap-1">
            <NuxtLink
              v-for="item in more"
              :key="item.to"
              :to="item.to"
              class="sheet-item"
              :class="isActive(item.to) ? 'sheet-item-active' : ''"
            >
              <span class="relative inline-flex">
                <component :is="item.icon" class="h-6 w-6 shrink-0" />
                <span v-if="item.badge" class="badge">{{ item.badge > 99 ? '99+' : item.badge }}</span>
              </span>
              <span class="text-xs leading-snug text-center line-clamp-2">{{ item.label }}</span>
            </NuxtLink>
          </div>

          <!-- Account and app settings: live here (not in the top bar) on phones, as in a native app -->
          <div class="mt-3 border-t border-line pt-2 space-y-1">
            <div class="sheet-row cursor-default hover:bg-transparent">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
              </svg>
              <span class="flex-1">{{ $t('layout.language') }}</span>
              <LangSwitch />
            </div>
            <div class="sheet-row cursor-default hover:bg-transparent">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
              <span class="flex-1">{{ $t('mobileNav.appearance') }}</span>
              <ThemeSwitch />
            </div>
            <button type="button" class="sheet-row" @click="act('password')">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              {{ $t('password.change_title') }}
            </button>
            <button type="button" class="sheet-row text-danger" @click="act('logout')">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              {{ $t('nav.logout') }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue';
import { useRoute } from 'vue-router';
import LangSwitch from '../LangSwitch.vue';
import ThemeSwitch from '../ThemeSwitch.vue';

export interface PortalNavEntry {
  to: string;
  label: string;
  icon: Component | string;
  badge?: number;
}

const props = defineProps<{
  /** Up to four pages on the bar itself; the "More" tab comes after them. */
  tabs: PortalNavEntry[];
  /** Every other page, shown in the "More" sheet. */
  more: PortalNavEntry[];
  /** The portal's home path: active only on itself, not on every page below it. */
  home: string;
}>();

const emit = defineEmits<{ password: []; logout: [] }>();

const route = useRoute();
const moreOpen = ref(false);


const isActive = (to: string) => (to === props.home ? route.path === to : route.path === to || route.path.startsWith(`${to}/`));
const moreActive = computed(() => props.more.some((i) => isActive(i.to)));
const moreBadge = computed(() => props.more.reduce((n, i) => n + (i.badge ?? 0), 0));

// Opening a page closes the sheet.
watch(() => route.path, () => { moreOpen.value = false; });

// The home screen's greeting in the top bar opens this sheet (account and settings).
defineExpose({ openMore: () => { moreOpen.value = true; } });

function act(what: 'password' | 'logout') {
  moreOpen.value = false;
  if (what === 'password') emit('password');
  else emit('logout');
}
</script>

<style scoped lang="postcss">
.tab {
  @apply relative flex flex-col items-center justify-center gap-0.5 px-1 min-w-0 text-ink-muted transition-colors select-none;
}
.tab-active {
  @apply text-primary font-semibold;
}
.tab-active::before {
  content: '';
  @apply absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-10 rounded-b-full bg-primary;
}
.badge {
  @apply absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-white text-[10px] font-bold leading-[17px] text-center;
}
.sheet-item {
  @apply flex flex-col items-center justify-start gap-1.5 rounded-xl px-2 py-3 text-ink-muted hover:bg-surface-2 transition-colors;
}
.sheet-item-active {
  @apply bg-primary-soft text-primary font-semibold;
}
.sheet-row {
  @apply w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-ink hover:bg-surface-2 transition-colors;
}
.sheet-fade-enter-active, .sheet-fade-leave-active { transition: opacity 0.2s; }
.sheet-fade-enter-from, .sheet-fade-leave-to { opacity: 0; }
.sheet-up-enter-active, .sheet-up-leave-active { transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
.sheet-up-enter-from, .sheet-up-leave-to { transform: translateY(100%); }
@media (prefers-reduced-motion: reduce) {
  .sheet-up-enter-active, .sheet-up-leave-active, .sheet-fade-enter-active, .sheet-fade-leave-active { transition: none; }
}
</style>
