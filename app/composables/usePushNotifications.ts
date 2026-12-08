import { ref, onMounted } from 'vue';
import type { Socket } from 'socket.io-client';
import { createApiSocket } from '../infrastructure/websocket/socketClient';
import { useAuthStore } from '../application/stores/auth';
import { useApiClient } from '../infrastructure/api/apiClient';
import { pushOnThisDevice, subscribeThisDevice } from '../utils/webPush';

let socketInstance: Socket | null = null;

export const usePushNotifications = () => {
  const api = useApiClient();
  const isSupported = ref(false);
  const permission = ref<NotificationPermission>('default');
  const lastNotification = ref<any>(null);

  // Read in onMounted, not here: the server renders with 'default', and the first client render
  // must match it (otherwise the bell's "turn on" dot causes a hydration mismatch).
  const readPermission = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      isSupported.value = true;
      permission.value = Notification.permission;
    }
  };

  // Play subtle pleasant chime using Web Audio API (Zero external audio file needed!)
  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {
      // Audio autoplay may be restricted until user gesture
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!isSupported.value) return false;
    try {
      const res = await Notification.requestPermission();
      permission.value = res;
      if (res === 'granted') {
        // From now on the server also sends to this phone while EduSmart is closed.
        await subscribeThisDevice(api as never);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error requesting notification permission:', err);
      return false;
    }
  };

  const registerServiceWorker = async () => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js');
      } catch {
        // Service worker optional in non-https local dev
      }
    }
  };

  // Where tapping a popup leads: parents and teachers go to their notifications screen
  // (or the chat for a message), like the Web Push the server sends when the app is closed.
  const tapTarget = (kind: 'notice' | 'chat', link?: unknown) => {
    const portal = typeof window !== 'undefined' ? window.location.pathname.split('/')[1] ?? '' : '';
    const app = portal === 'parent' || portal === 'teacher';
    if (kind === 'chat') return app ? `/${portal}/chat` : `/${portal}`;
    if (app) return `/${portal}/notifications`;
    return typeof link === 'string' && link.startsWith('/') && !link.startsWith('//') ? link : `/${portal}`;
  };

  const showNotification = async (title: string, options?: NotificationOptions & { url?: string }) => {
    if (!isSupported.value || permission.value !== 'granted') return;

    try {
      playChime();
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready.catch(() => null);
        if (reg && reg.showNotification) {
          // The service worker's notificationclick opens data.url.
          await reg.showNotification(title, {
            badge: '/icon-192.png',
            icon: '/icon-192.png',
            ...options,
            data: { url: options?.url ?? '/' },
          });
          return;
        }
      }

      const notif = new Notification(title, {
        badge: '/icon-192.png',
        icon: '/icon-192.png',
        ...options,
      });

      notif.onclick = () => {
        window.focus();
        notif.close();
        if (options?.url) navigateTo(options.url);
      };
    } catch (err) {
      console.error('Error displaying notification:', err);
    }
  };

  const initSocketListeners = () => {
    const auth = useAuthStore();

    if (!socketInstance) {
      socketInstance = createApiSocket();

      socketInstance.on('connect', () => {
        if (auth.user?.userId) {
          socketInstance?.emit('join:user', auth.user.userId);
        }
      });

      // 1. General in-app push (attendance, bus board/alight, homework)
      // With push on this device the service worker shows the notification; showing it here too
      // would make two.
      socketInstance.on('new-notification', (notif: any) => {
        lastNotification.value = notif;
        if (pushOnThisDevice()) return;
        const title = notif.titleLo || notif.titleEn || 'EduSmart notice';
        const body = notif.messageLo || notif.messageEn || '';
        showNotification(title, { body, url: tapTarget('notice', notif.link) });
      });

      // 2. Chat messages notification
      socketInstance.on('chat:notification', (data: any) => {
        if (pushOnThisDevice()) return;
        const sender = data.senderName || 'New Message';
        const body = data.message?.content || 'Sent you a message';
        showNotification(sender, { body, url: tapTarget('chat') });
      });
    }

    if (socketInstance.connected && auth.user?.userId) {
      socketInstance.emit('join:user', auth.user.userId);
    }
  };

  onMounted(() => {
    readPermission();
    registerServiceWorker();
    initSocketListeners();
    // Allowed before: keep this device signed up for whoever is signed in now.
    if (permission.value === 'granted') void subscribeThisDevice(api as never);
  });

  return {
    isSupported,
    permission,
    lastNotification,
    requestPermission,
    showNotification,
    playChime,
  };
};
