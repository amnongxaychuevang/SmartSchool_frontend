<template>
  <div ref="containerRef" class="relative">
    <!-- Bell Trigger Button -->
    <button
      type="button"
      class="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      :title="tooltip"
      :aria-label="$t('notifications.title')"
      @click="toggleDropdown"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>

      <!-- Unread Count Badge -->
      <span
        v-if="unreadCount > 0"
        class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-rose-500 rounded-full flex items-center justify-center shadow-xs animate-pulse"
      >
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
      <span
        v-else-if="permission === 'default'"
        class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400"
      />
    </button>

    <!-- Notification Dropdown Popover -->
    <transition name="dropdown">
      <div
        v-if="isOpen"
        class="fixed inset-x-2 sm:left-auto sm:w-96 top-[calc(4.5rem+env(safe-area-inset-top))] max-h-[calc(100dvh-10.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] lg:absolute lg:right-0 lg:top-full lg:mt-2 lg:max-h-[520px] rounded-2xl overflow-hidden shadow-2xl z-50 bg-surface border border-line flex flex-col"
      >
        <!-- Header -->
        <div class="p-3.5 px-4 border-b border-line flex items-center justify-between gap-2 bg-surface-2">
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-bold text-ink">{{ $t('notifications.title') }}</h3>
            <span
              v-if="unreadCount > 0"
              class="badge-info"
            >
              {{ unreadCount }} {{ $t('notifications.new') }}
            </span>
          </div>

        </div>

        <!-- System Push Permission Banner if not enabled yet -->
        <div
          v-if="permission === 'default'"
          class="p-3 bg-amber-500/10 border-b border-amber-500/20 text-xs flex items-center justify-between gap-2 text-amber-700 dark:text-amber-300"
        >
          <div class="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.7V5a2 2 0 10-4 0v.3A6 6 0 006 11v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            <span class="text-[11px] leading-tight">{{ $t('notifications.enable_push_prompt') }}</span>
          </div>
          <button
            type="button"
            class="btn-primary text-[11px] px-2.5 py-1 shrink-0"
            @click="requestPermission"
          >
            {{ $t('notifications.enable') }}
          </button>
        </div>

        <NotificationList class="flex-1 min-h-0" @navigate="isOpen = false" />
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import NotificationList from './notifications/NotificationList.vue';
import { usePushNotifications } from '../composables/usePushNotifications';
import { useAppMode } from '../composables/useAppMode';
import { useNotificationsStore } from '../application/stores/notifications';

const { t } = useI18n();
const route = useRoute();
const { permission, requestPermission, lastNotification } = usePushNotifications();
const store = useNotificationsStore();
const isApp = useAppMode();

const isOpen = ref(false);
const containerRef = ref<HTMLElement | null>(null);
const unreadCount = computed(() => store.unreadCount);

const tooltip = computed(() => (unreadCount.value > 0
  ? t('notifications.unread_n', { n: unreadCount.value })
  : t('notifications.title')));

// Phones/tablets in the parent and teacher apps: the list opens as its own screen, like a native app.
const portal = computed(() => route.path.split('/')[1] ?? '');
const fullScreen = computed(() => isApp.value && (portal.value === 'parent' || portal.value === 'teacher'));

function toggleDropdown() {
  if (fullScreen.value) {
    navigateTo(`/${portal.value}/notifications`);
    return;
  }
  isOpen.value = !isOpen.value;
  if (isOpen.value) store.fetchList().catch(() => {});
}

// A new notification over the socket: bump the badge (and refresh an open list).
watch(lastNotification, (n) => { if (n) store.onIncoming(); });

function handleClickOutside(e: MouseEvent) {
  if (containerRef.value && !containerRef.value.contains(e.target as Node)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  store.fetchUnreadCount();
  document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.97);
}
</style>
