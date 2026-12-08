import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { useApiClient } from '../../infrastructure/api/apiClient';
import type { ApiResponse } from '../../infrastructure/api/types';
import type { NotificationItem } from '../../utils/notificationMeta';

/**
 * The signed-in user's in-app notifications, shared by the bell (badge, desktop dropdown)
 * and the full-screen list on phones, so reading or deleting in one updates the other.
 */
export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref<NotificationItem[]>([]);
  const unreadCount = ref(0);
  const loading = ref(false);
  const loaded = ref(false);

  const unread = computed(() => items.value.filter((n) => !n.isRead));
  const earlier = computed(() => items.value.filter((n) => n.isRead));

  async function fetchUnreadCount() {
    try {
      const res = await useApiClient()<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count');
      unreadCount.value = res.data?.unreadCount || 0;
    } catch { /* keep the last count */ }
  }

  async function fetchList() {
    loading.value = true;
    try {
      const res = await useApiClient()<ApiResponse<{ notifications: NotificationItem[]; unreadCount: number }>>('/notifications/my?limit=50');
      items.value = res.data?.notifications ?? [];
      unreadCount.value = res.data?.unreadCount ?? unreadCount.value;
      loaded.value = true;
    } finally {
      loading.value = false;
    }
  }

  function markRead(item: NotificationItem) {
    if (item.isRead) return;
    item.isRead = true;
    unreadCount.value = Math.max(0, unreadCount.value - 1);
    useApiClient()(`/notifications/${item.notificationId}/read`, { method: 'PUT' }).catch(() => {});
  }

  async function markAllRead() {
    items.value.forEach((n) => { n.isRead = true; });
    unreadCount.value = 0;
    await useApiClient()('/notifications/read-all', { method: 'PUT' }).catch(() => {});
  }

  /** Removes it from the list at once; puts it back if the server refuses. */
  async function remove(item: NotificationItem) {
    const index = items.value.indexOf(item);
    if (index < 0) return;
    items.value.splice(index, 1);
    if (!item.isRead) unreadCount.value = Math.max(0, unreadCount.value - 1);
    try {
      await useApiClient()(`/notifications/${item.notificationId}`, { method: 'DELETE' });
    } catch (err) {
      items.value.splice(index, 0, item);
      if (!item.isRead) unreadCount.value += 1;
      throw err;
    }
  }

  async function clearRead() {
    await useApiClient()('/notifications/read', { method: 'DELETE' });
    items.value = items.value.filter((n) => !n.isRead);
  }

  /** A notification pushed over the socket while the app is open. */
  function onIncoming() {
    unreadCount.value += 1;
    if (loaded.value) fetchList().catch(() => {});
  }

  return { items, unread, earlier, unreadCount, loading, loaded, fetchUnreadCount, fetchList, markRead, markAllRead, remove, clearRead, onIncoming };
});
