<template>
  <div class="min-h-screen flex">
    <!-- ── Sidebar ─────────────────────────────────────── -->
    <!-- Mobile Overlay -->
    <transition name="fade">
      <div
        v-if="sidebarOpen && isMobile"
        class="fixed inset-0 bg-black/50 z-40 lg:hidden"
        @click="sidebarOpen = false"
      />
    </transition>

    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ease-in-out',
        sidebarOpen ? 'w-64 translate-x-0' : 'w-[68px] -translate-x-full lg:translate-x-0'
      ]"
      class="bg-white dark:bg-[#080e1a] border-r border-slate-200 dark:border-slate-800"
    >
      <!-- Logo -->
      <div class="h-16 flex items-center gap-3 px-4 shrink-0 border-b border-slate-200 dark:border-slate-800">
        <SidebarBrand :expanded="sidebarOpen" portal="teacher" />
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
                class="ml-auto w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
                style="box-shadow: 0 0 6px #f59e0b;"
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
      <header
        class="h-16 flex items-center gap-2 sm:gap-4 px-3 sm:px-6 sticky top-0 z-40 shrink-0 bg-white/90 dark:bg-[#080e1a]/85 border-b border-slate-200 dark:border-slate-800 backdrop-blur-md">
        <!-- Toggle -->
        <button class="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-all shrink-0" @click="sidebarOpen = !sidebarOpen">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <!-- Phone: up to two smaller lines; wider screens: one line, cut with an ellipsis (full text on hover) -->
        <h1 class="min-w-0 line-clamp-2 text-sm leading-tight sm:line-clamp-none sm:truncate sm:text-lg sm:leading-normal text-slate-800 dark:text-white font-semibold" :title="currentPageTitle">{{ currentPageTitle }}</h1>

        <!-- Spacer -->
        <div class="flex-1"/>

        <!-- Notification Bell -->
        <NotificationBell />

        <!-- Theme Switch -->
        <ThemeSwitch />

        <!-- Lang Switch -->
        <LangSwitch />

        <!-- Profile Button -->
        <div class="relative">
          <button
            class="flex items-center gap-2.5 p-1 sm:pl-2 sm:pr-3 sm:py-1.5 rounded-xl hover:bg-slate-800/80 transition-all group"
            style="border: 1px solid rgba(148,163,184,0.08);"
            @click="profileOpen = !profileOpen"
          >
            <div
class="w-8 h-8 rounded-lg flex items-center justify-center text-amber-300 font-bold text-sm shrink-0"
              style="background: rgba(245,158,11,0.15);">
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
      <main class="flex-1 p-6 overflow-auto">
        <slot />
      </main>
      <ChangePasswordModal v-model:open="passwordOpen" />
    </div>
  </div>
</template>

<script setup lang="ts">
import SidebarBrand from '../components/layout/SidebarBrand.vue';
import { useModulesStore } from '../application/stores/modules';
import { ref, computed, resolveComponent } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../application/stores/auth';
import { useChatStore } from '../application/stores/chat';
import LangSwitch from '../components/LangSwitch.vue';
import ThemeSwitch from '../components/ThemeSwitch.vue';
import ChangePasswordModal from '../components/ChangePasswordModal.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const chatStore = useChatStore();
const { t } = useI18n();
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

const userInitial = computed(() => authStore.user?.fullNameEn?.[0]?.toUpperCase() ?? 'T');

// Pages of a module the school turned off are left out.
const modulesStore = useModulesStore();
const navItems = computed(() => [
  { to: '/teacher',               label: t('nav.dashboard'),      icon: resolveComponent('IconDashboard') },
  { to: '/teacher/chat',          label: t('chat.title'),          icon: resolveComponent('IconChat'), badge: chatStore.totalUnreadCount },
  { to: '/teacher/schedule',      label: t('teacherPortal.my_schedule'),    icon: resolveComponent('IconClasses') },
  { to: '/teacher/calendar',      label: t('calendar.title'),     icon: resolveComponent('IconSchedule') },
  { to: '/teacher/classes',       label: t('nav.classes'),     icon: resolveComponent('IconClasses') },
  { to: '/teacher/attendance',    label: t('nav.attendance'),     icon: resolveComponent('IconAttendance') },
  { to: '/teacher/grades',        label: t('nav.grades'),         icon: resolveComponent('IconReports') },
  { to: '/teacher/assignments',   label: t('nav.assignments'),    icon: resolveComponent('IconLeave') },
  { to: '/teacher/behavior',      label: t('teacher_behavior.title'), icon: resolveComponent('IconBehavior') },
  { to: '/teacher/leaves',        label: t('teacherPortal.leave_approvals'),icon: resolveComponent('IconAttendance') },
  { to: '/teacher/my-leave',      label: t('teacher_leave.my_title'), icon: resolveComponent('IconLeave') },
  { to: '/teacher/payslips',      label: t('payroll.my_payslips'), icon: resolveComponent('IconWallet') },
  { to: '/teacher/students',      label: t('nav.students'),       icon: resolveComponent('IconStudents') },
  { to: '/teacher/announcements', label: t('nav.announcements'),  icon: resolveComponent('IconReports') },
].filter((item) => modulesStore.pageEnabled(item.to)));

const isActive = (to: string) => {
  if (to === '/teacher') return route.path === '/teacher';
  return route.path.startsWith(to);
};

const currentPageTitle = computed(() => {
  const current = navItems.value.find(item => isActive(item.to));
  return current ? current.label : 'Teacher Portal';
});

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
  @apply bg-amber-500/10 text-amber-400;
  border: 1px solid rgba(245, 158, 11, 0.15);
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
