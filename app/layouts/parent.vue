<template>
  <div class="app-shell min-h-screen flex" :style="{ '--tabbar-h': isTabPage ? 'calc(4rem + 1px + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)' }">
    <!-- --tabbar-h: room the bottom tab bar takes (0 on pages opened from "More"); fixed bars sit above it -->
    <!-- ── Sidebar ─────────────────────────────────────── -->
    <!-- Phones use the bottom tab bar (PortalBottomNav); the sidebar is for tablets in landscape and computers -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 hidden lg:flex flex-col transition-all duration-300 ease-in-out',
        sidebarOpen ? 'w-64' : 'w-[68px]'
      ]"
      class="bg-white dark:bg-[#080e1a] border-r border-slate-200 dark:border-slate-800"
    >
      <!-- Logo -->
      <div class="h-16 flex items-center gap-3 px-4 shrink-0 border-b border-slate-200 dark:border-slate-800">
        <SidebarBrand :expanded="sidebarOpen" portal="parent" />
      </div>

      <!-- Nav -->
      <nav class="flex-1 overflow-y-auto py-4 px-2.5 space-y-1 scrollbar-thin">
        <div v-for="item in navItems" :key="item.to" class="flex flex-col gap-0.5">
          <NuxtLink
            :to="item.to"
            :class="['nav-item', isActive(item.to) ? 'active' : '']"
            :title="!sidebarOpen ? item.label : ''"
            @click="closeSidebarOnMobile"
          >
            <component :is="item.icon" class="h-[18px] w-[18px] shrink-0" />
            <transition name="fade-slide">
              <span v-if="sidebarOpen" class="truncate">{{ item.label }}</span>
            </transition>
            <transition name="fade">
              <span
                v-if="sidebarOpen && item.badge && item.badge > 0"
                class="ml-auto px-1.5 py-0.2 text-[10px] font-bold text-white bg-teal-500 rounded-full"
              >
                {{ item.badge }}
              </span>
              <span
                v-else-if="sidebarOpen && isActive(item.to)"
                class="ml-auto w-1.5 h-1.5 rounded-full bg-pink-400 shrink-0"
                style="box-shadow: 0 0 6px #ec4899;"
              />
            </transition>
          </NuxtLink>
        </div>
      </nav>

      <!-- Logout -->
      <div class="border-t border-slate-200 dark:border-slate-800 p-3 shrink-0">
        <button class="w-full flex items-center justify-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all text-sm" @click="handleLogout">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span v-if="sidebarOpen">{{ $t('nav.logout') }}</span>
        </button>
      </div>
    </aside>

    <!-- ── Main Content ─────────────────────────────────── -->
    <div :class="['flex flex-col flex-1 min-w-0 min-h-screen transition-all duration-300', sidebarOpen ? 'lg:ml-64' : 'lg:ml-[68px]']">
      <!-- Topbar -->
      <!-- Phones/tablets: slides away while scrolling down, back on scrolling up (native app bar) -->
      <header
        :class="headerHidden ? '-translate-y-full lg:translate-y-0' : ''"
        class="transition-transform duration-200 h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] flex items-center gap-2 sm:gap-4 px-4 sm:px-6 sticky top-0 z-40 shrink-0 bg-white/90 dark:bg-[#080e1a]/85 border-b border-slate-200 dark:border-slate-800 backdrop-blur-md">
        <!-- Toggle (computers) -->
        <button class="w-8 h-8 hidden lg:flex items-center justify-center rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-all shrink-0" @click="sidebarOpen = !sidebarOpen">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <!-- A page opened from "More" or a sub-page (receipt, report card): a back arrow before the title, as in a native app -->
        <BackButton v-if="!isTabPage" variant="plain" class="lg:hidden -ml-2" :fallback="backFallback" />
        <!-- One line like a native app's title bar, cut with an ellipsis (full text on hover).
             Pushed screens on phones: centred between the back arrow and an equal blank space. -->
        <!-- Tab pages on phones: a greeting with the user's photo and name instead of the title -->
        <AppBarGreeting v-if="isTabPage" class="lg:hidden" @click="navigateTo('/parent/profile')" />
        <h1
          class="min-w-0 truncate text-lg font-bold lg:font-semibold text-slate-800 dark:text-white"
          :class="[isTabPage ? '' : 'flex-1 text-center lg:flex-none lg:text-left', isTabPage ? 'sr-only lg:not-sr-only' : '']"
          :title="currentPageTitle"
        >{{ currentPageTitle }}</h1>
        <!-- Spacer -->
        <div class="flex-1" :class="isTabPage ? '' : 'hidden lg:block'" />

        <!-- Phones: the page's main action (<AppBarAction>) as an icon on the right of the bar
             (before the bell on tab pages). A pushed screen without one keeps a blank the size of
             the back arrow so the title stays centred. -->
        <button
          v-if="appBarAction"
          type="button"
          class="w-10 h-10 shrink-0 lg:hidden rounded-full inline-flex items-center justify-center text-primary hover:bg-surface-2 active:bg-surface-2 disabled:opacity-40 transition-colors"
          :class="isTabPage ? '' : '-mr-2'"
          :aria-label="appBarAction.label"
          :title="appBarAction.label"
          :disabled="appBarAction.disabled"
          @click="appBarAction.onClick()"
        >
          <svg xmlns="http://www.w3.org/2000/svg" :class="appBarAction.icon === 'edit' ? 'h-5 w-5' : 'h-6 w-6'" fill="none" viewBox="0 0 24 24" stroke="currentColor" :stroke-width="appBarAction.icon && appBarAction.icon !== 'plus' ? 1.9 : 2.2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="APP_BAR_ICONS[appBarAction.icon ?? 'plus']" /></svg>
        </button>
        <span v-else-if="!isTabPage" class="w-10 h-10 -mr-2 shrink-0 lg:hidden" aria-hidden="true" />

        <!-- Notification Bell: tab pages only on phones (a pushed screen keeps its bar to back + title) -->
        <NotificationBell :class="isTabPage ? '' : 'hidden lg:block'" />

        <!-- Theme, language and profile: in the top bar on computers; in the "More" sheet on phones -->
        <div class="hidden lg:flex items-center gap-2">
          <ThemeSwitch />
          <LangSwitch />
        </div>

        <!-- Profile Button -->
        <div class="relative hidden lg:block">
          <button
            class="flex items-center gap-2.5 p-1 sm:pl-2 sm:pr-3 sm:py-1.5 rounded-xl hover:bg-slate-800/80 transition-all group profile-dropdown"
            style="border: 1px solid rgba(148,163,184,0.08);"
            @click="profileOpen = !profileOpen"
          >
            <div
class="w-8 h-8 rounded-lg flex items-center justify-center text-pink-300 font-bold text-sm shrink-0"
              style="background: rgba(236,72,153,0.15);">
              {{ userInitial }}
            </div>
            <div class="text-left hidden sm:block">
              <p class="text-xs font-semibold text-slate-800 dark:text-white leading-tight">{{ authStore.user?.fullNameEn }}</p>
              <p class="text-[10px] text-slate-500 capitalize">{{ authStore.user?.role }}</p>
            </div>
            <svg
xmlns="http://www.w3.org/2000/svg"
              :class="['hidden sm:block h-4 w-4 text-slate-500 transition-transform', profileOpen ? 'rotate-180' : '']"
              fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <!-- Dropdown -->
          <transition name="profile-drop">
            <div
v-if="profileOpen"
              class="absolute right-0 top-full mt-2 w-56 rounded-2xl overflow-hidden z-50 bg-white dark:bg-[#0a1120] border border-slate-200 dark:border-slate-800 shadow-xl">
              <div class="p-2">
                <button class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all text-sm" @click="profileOpen = false; navigateTo('/parent/profile')">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                  {{ $t('profile.title') }}
                </button>
                <button class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all text-sm" @click="openChangePassword">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  {{ $t('password.change_title') }}
                </button>
              </div>
            </div>
          </transition>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 p-4 sm:p-6 pb-[calc(var(--tabbar-h)+1.5rem)] lg:pb-6 overflow-auto">
        <slot />
      </main>
      <ChangePasswordModal v-model:open="passwordOpen" />
      <!-- Phones: the tab bar shows on the tab pages only; other pages open full screen like an app's pushed screen -->
      <PortalBottomNav v-if="isTabPage" :tabs="mobileTabs" :more="mobileMore" home="/parent" @password="navigateTo('/parent/change-password')" @logout="handleLogout" />
      <InstallAppBanner />
    </div>
  </div>
</template>

<script setup lang="ts">
import SidebarBrand from '../components/layout/SidebarBrand.vue';
import PortalBottomNav from '../components/layout/PortalBottomNav.vue';
import AppBarGreeting from '../components/layout/AppBarGreeting.vue';
import InstallAppBanner from '../components/InstallAppBanner.vue';
import { useModulesStore } from '../application/stores/modules';
import { ref, computed, resolveComponent, onMounted, onBeforeUnmount, provide } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../application/stores/auth';
import { useChatStore } from '../application/stores/chat';
import LangSwitch from '../components/LangSwitch.vue';
import ThemeSwitch from '../components/ThemeSwitch.vue';
import ChangePasswordModal from '../components/ChangePasswordModal.vue';
import BackButton from '../components/BackButton.vue';
import { useHideOnScroll } from '../composables/useHideOnScroll';
import { APP_BAR_ACTION, APP_BAR_ICONS, createAppBarActionSlot } from '../composables/useAppBarAction';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const chatStore = useChatStore();
const sidebarOpen = ref(true);
const profileOpen = ref(false);
const isMobile = ref(false);

const handleResize = () => {
  isMobile.value = window.innerWidth < 1024;
  if (!isMobile.value) sidebarOpen.value = true;
};

const closeSidebarOnMobile = () => {
  if (isMobile.value) {
    sidebarOpen.value = false;
  }
};

onMounted(() => {
  isMobile.value = window.innerWidth < 1024;
  sidebarOpen.value = !isMobile.value;
  window.addEventListener('resize', handleResize);
  chatStore.fetchConversations();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
});

const userInitial = computed(() => authStore.user?.fullNameEn?.[0]?.toUpperCase() ?? 'P');

// Pages of a module the school turned off are left out.
const modulesStore = useModulesStore();
const navItems = computed(() => [
  { to: '/parent',            label: t('parentPortal.dashboard'),  icon: resolveComponent('IconDashboard') },
  { to: '/parent/chat',       label: t('chat.title'),              icon: resolveComponent('IconChat'), badge: chatStore.totalUnreadCount },
  { to: '/parent/attendance', label: t('parentPortal.childs_attendance'), icon: resolveComponent('IconAttendance') },
  { to: '/parent/grades',     label: t('parentPortal.childs_grades'),     icon: resolveComponent('IconReports') },
  { to: '/parent/wallet',     label: t('parentPortal.childs_wallet'),     icon: resolveComponent('IconStudents') },
  { to: '/parent/fees',       label: t('parent_fees.title'),              icon: resolveComponent('IconWallet') },
  { to: '/parent/assignments', label: t('assignments.title'),             icon: resolveComponent('IconLeave') },
  { to: '/parent/behavior',   label: t('parent_behavior.title'),          icon: resolveComponent('IconBehavior') },
  { to: '/parent/transport',  label: t('parent_transport.title'),         icon: resolveComponent('IconBus') },
  { to: '/parent/library',    label: t('parent_library.title'),           icon: resolveComponent('IconBook') },
  { to: '/parent/schedule',   label: t('parentPortal.schedule'),          icon: resolveComponent('IconSchedule') },
  { to: '/parent/calendar',   label: t('calendar.title'),                 icon: resolveComponent('IconSchedule') },
  { to: '/parent/leave',      label: t('parentPortal.leave_requests'),    icon: resolveComponent('IconLeave') },
  { to: '/parent/announcements', label: t('parentPortal.announcements'),  icon: resolveComponent('IconNotifications') },
].filter((item) => modulesStore.pageEnabled(item.to)));

const isActive = (to: string) => {
  if (to === '/parent') return route.path === '/parent';
  return route.path.startsWith(to);
};

// A page below the menu declares itself with definePageMeta({ subPage: { titleKey, back } }).
type SubPageMeta = { titleKey: string; back: string | ((r: typeof route) => string) };
const subPage = computed(() => {
  const meta = route.meta.subPage as SubPageMeta | undefined;
  if (!meta) return undefined;
  return { titleKey: meta.titleKey, back: typeof meta.back === 'function' ? meta.back(route) : meta.back };
});
const headerHidden = useHideOnScroll();
// A page's main action, drawn on the right of the phone app bar (see AppBarAction).
const appBarAction = createAppBarActionSlot();
provide(APP_BAR_ACTION, appBarAction);

const currentPageTitle = computed(() => {
  if (subPage.value) return t(subPage.value.titleKey);
  const current = navItems.value.find(item => isActive(item.to));
  return current ? current.label : t('parentPortal.title');
});

// Phones: four pages on the bottom tab bar, with short labels; the first four of this list whose
// module is on. Everything else is under "More".
const TAB_PICKS = [
  { to: '/parent',            label: t('mobileNav.home') },
  { to: '/parent/attendance', label: t('mobileNav.attendance') },
  { to: '/parent/wallet',     label: t('mobileNav.wallet') },
  { to: '/parent/chat',       label: t('chat.title') },
  { to: '/parent/grades',     label: t('nav.grades') },
];
const mobileTabs = computed(() => TAB_PICKS
  .map((pick) => {
    const item = navItems.value.find((i) => i.to === pick.to);
    return item ? { ...item, label: pick.label } : null;
  })
  .filter((i): i is NonNullable<typeof i> => i !== null)
  .slice(0, 4));
// Phones: is this page one of the bottom tabs? Anything else opens as a pushed screen
// (no tab bar, a back arrow in the top bar).
const isTabPage = computed(() => !subPage.value && mobileTabs.value.some((tab) => tab.to === route.path));
const backFallback = computed(() => subPage.value?.back ?? '/parent');
const mobileMore = computed(() => navItems.value.filter((i) => !mobileTabs.value.some((tab) => tab.to === i.to)));

const passwordOpen = ref(false);
const openChangePassword = () => {
  profileOpen.value = false;
  passwordOpen.value = true;
};

const handleLogout = () => {
  authStore.logout();
  router.push('/');
};
</script>

<style scoped lang="postcss">
.nav-item {
  @apply flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-slate-800/40 hover:text-white transition-all duration-200;
}
.nav-item.active {
  @apply bg-pink-500/10 text-pink-400;
  border: 1px solid rgba(236, 72, 153, 0.15);
}
.fade-slide-enter-active, .fade-slide-leave-active { transition: opacity 0.2s, transform 0.2s; }
.fade-slide-enter-from { opacity: 0; transform: translateX(-6px); }
.fade-slide-leave-to   { opacity: 0; transform: translateX(-6px); }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.profile-drop-enter-active, .profile-drop-leave-active { transition: opacity 0.2s, transform 0.2s; }
.profile-drop-enter-from { opacity: 0; transform: translateY(-8px) scale(0.97); }
.profile-drop-leave-to   { opacity: 0; transform: translateY(-8px) scale(0.97); }
</style>
