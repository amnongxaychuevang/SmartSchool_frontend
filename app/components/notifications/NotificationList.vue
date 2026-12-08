<template>
  <!-- The notification feed: "New" (unread) then "Earlier" (read). Tap opens the related page;
       swipe a row left (touch) or use its x (mouse) to delete; "Clear read" removes all read ones.
       Used by the bell's dropdown on computers and the full-screen page on phones. -->
  <div class="flex flex-col min-h-0">
    <!-- Actions -->
    <div v-if="store.items.length" class="flex items-center justify-between gap-2 px-4 py-2 border-b border-line">
      <button
        type="button"
        class="text-xs font-semibold text-primary hover:underline disabled:text-ink-subtle disabled:no-underline"
        :disabled="!store.unreadCount"
        @click="store.markAllRead()"
      >
        {{ $t('notifications.mark_all_read') }}
      </button>
      <button
        type="button"
        class="text-xs font-semibold text-danger hover:underline disabled:text-ink-subtle disabled:no-underline"
        :disabled="!store.earlier.length || clearing"
        @click="clearRead"
      >
        {{ $t('notifications.clear_read') }}
      </button>
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
      <LoadingSpinner v-if="store.loading && !store.loaded" class="py-8" />
      <EmptyState v-else-if="!store.items.length" icon="bell" :title="$t('notifications.empty')" />

      <template v-for="group in groups" :key="group.key">
        <h3 v-if="group.items.length" class="sticky top-0 z-[1] bg-surface-2/95 backdrop-blur px-4 py-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
          {{ $t(group.label) }}
        </h3>
        <ul class="divide-y divide-line">
          <li v-for="item in group.items" :key="item.notificationId" class="relative overflow-hidden">
            <!-- Revealed under the row while swiping -->
            <div class="absolute inset-0 flex items-center justify-end bg-danger px-5 text-white" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" :d="TRASH" /></svg>
            </div>
            <div
              class="group relative flex items-start gap-3 px-4 py-3 cursor-pointer touch-pan-y"
              :class="[item.isRead ? 'bg-surface' : 'bg-primary-soft', swipe.id === item.notificationId && swipe.dragging ? '' : 'transition-transform duration-200']"
              :style="{ transform: `translateX(${swipe.id === item.notificationId ? swipe.dx : 0}px)` }"
              @pointerdown="onDown($event, item)"
              @pointermove="onMove"
              @pointerup="onUp(item)"
              @pointercancel="resetSwipe"
              @click="open(item)"
            >
              <ValueTile size="sm" :tone="meta(item).tone">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="meta(item).icon" /></svg>
              </ValueTile>
              <div class="flex-1 min-w-0">
                <div class="flex items-baseline justify-between gap-2">
                  <p class="text-sm text-ink truncate" :class="item.isRead ? 'font-medium' : 'font-bold'">{{ titleOf(item) }}</p>
                  <span class="shrink-0 text-[11px] text-ink-subtle tnum">{{ when(item.sentAt) }}</span>
                </div>
                <p class="mt-0.5 text-sm leading-snug line-clamp-2" :class="item.isRead ? 'text-ink-muted' : 'text-ink'">{{ pick(item.messageLo, item.messageEn) }}</p>
              </div>
              <span v-if="!item.isRead" class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              <!-- Mouse: delete without swiping -->
              <button
                type="button"
                class="hidden lg:inline-flex absolute right-2 bottom-2 h-7 w-7 items-center justify-center rounded-lg text-ink-subtle opacity-0 group-hover:opacity-100 hover:bg-danger-soft hover:text-danger transition"
                :aria-label="$t('common.delete')"
                :title="$t('common.delete')"
                @click.stop="remove(item)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="TRASH" /></svg>
              </button>
            </div>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useNotificationsStore } from '../../application/stores/notifications';
import { notificationMeta, type NotificationItem } from '../../utils/notificationMeta';

const emit = defineEmits<{ navigate: [] }>();

const store = useNotificationsStore();
const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const toast = useToast();
const dialog = useDialog();
const f = useFormat();

const TRASH = 'M19 7l-.87 12.14A2 2 0 0116.14 21H7.86a2 2 0 01-1.99-1.86L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16';

const portal = computed(() => `/${route.path.split('/')[1] ?? ''}`);
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const meta = (n: NotificationItem) => notificationMeta(n, portal.value);
// The row's own title unless it is the old generic one; then the type's title.
const GENERIC = ['ແຈ້ງເຕືອນຈາກ EduSmart', 'EduSmart notice', 'ແຈ້ງເຕືອນກ່ຽວກັບລູກຂອງທ່ານ'];
const titleOf = (n: NotificationItem) => {
  const own = pick(n.titleLo, n.titleEn);
  return own && !GENERIC.includes(own) ? own : t(meta(n).titleKey);
};

const groups = computed(() => [
  { key: 'new', label: 'notifications.group_new', items: store.unread },
  { key: 'earlier', label: 'notifications.group_earlier', items: store.earlier },
]);

function when(iso: string) {
  const d = new Date(iso);
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return t('notifications.just_now');
  if (sec < 3600) return t('notifications.minutes_ago', { n: Math.floor(sec / 60) });
  if (sec < 86400) return t('notifications.hours_ago', { n: Math.floor(sec / 3600) });
  return f.date(iso);
}

function open(item: NotificationItem) {
  if (swipe.moved) return; // the click that ends a swipe
  store.markRead(item);
  const link = meta(item).link;
  if (link) {
    emit('navigate');
    router.push(link);
  }
}

async function remove(item: NotificationItem) {
  try {
    await store.remove(item);
  } catch {
    toast.error(t('notifications.delete_failed'));
  }
}

const clearing = ref(false);
function clearRead() {
  dialog.confirm({
    message: t('notifications.confirm_clear_read', { n: store.earlier.length }),
    confirmLabel: t('notifications.clear_read'),
    tone: 'danger',
    onConfirm: async () => {
      clearing.value = true;
      try { await store.clearRead(); } finally { clearing.value = false; }
    },
  });
}

// ── Swipe left to delete (touch only) ──
const SWIPE_DELETE = 96;
const swipe = reactive({ id: 0, startX: 0, startY: 0, dx: 0, dragging: false, moved: false });
function onDown(e: PointerEvent, item: NotificationItem) {
  if (e.pointerType === 'mouse') return;
  Object.assign(swipe, { id: item.notificationId, startX: e.clientX, startY: e.clientY, dx: 0, dragging: true, moved: false });
}
function onMove(e: PointerEvent) {
  if (!swipe.dragging) return;
  const dx = e.clientX - swipe.startX;
  // A mostly vertical move is a scroll, not a swipe.
  if (!swipe.moved && Math.abs(e.clientY - swipe.startY) > Math.abs(dx)) { resetSwipe(); return; }
  if (Math.abs(dx) > 6) swipe.moved = true;
  swipe.dx = Math.min(0, dx);
}
function onUp(item: NotificationItem) {
  if (!swipe.dragging) return;
  const far = swipe.dx <= -SWIPE_DELETE;
  swipe.dragging = false;
  if (far) {
    swipe.dx = -window.innerWidth;
    setTimeout(() => { remove(item); resetSwipe(); }, 180);
  } else {
    swipe.dx = 0;
    // Let the click that follows a real swipe be ignored, then clear.
    setTimeout(() => { swipe.moved = false; }, 0);
  }
}
function resetSwipe() {
  Object.assign(swipe, { id: 0, dx: 0, dragging: false, moved: false });
}
</script>
