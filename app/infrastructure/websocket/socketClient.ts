import type { ManagerOptions, Socket, SocketOptions } from 'socket.io-client';
import { io } from 'socket.io-client';

let socket: Socket | null = null;

/**
 * Where socket.io lives: the API server. Taken from the configured API URL
 * (http://localhost:5000/api in dev -> http://localhost:5000); a relative API URL
 * means the same origin as the page (behind nginx in production).
 * Every socket in the app must use this, not window.location.origin, which in dev
 * is the Nuxt server and has no socket.io endpoint.
 */
export function socketBaseUrl(): string {
  const api = (tryUseNuxtApp()?.$config.public.apiBaseUrl as string | undefined) || '';
  if (/^https?:\/\//.test(api)) return api.replace(/\/api\/?$/, '');
  return typeof window !== 'undefined' ? window.location.origin : '';
}

/**
 * A socket.io connection to the API, signed in with the current access token.
 * The server refuses sockets without a valid token (events carry student data),
 * so every socket in the app must be created here. The token is read on each
 * (re)connect; if it has expired, it is refreshed once and the socket retries.
 */
export function createApiSocket(options: Partial<ManagerOptions & SocketOptions> = {}): Socket {
  const getAuth = async () => (await import('../../application/stores/auth')).useAuthStore();
  const sock = io(socketBaseUrl(), {
    ...options,
    auth: (cb: (data: object) => void) => {
      getAuth().then((auth) => cb({ token: auth.token ?? '' })).catch(() => cb({ token: '' }));
    },
  });
  let retried = false;
  sock.on('connect', () => { retried = false; });
  sock.on('connect_error', async (err: Error) => {
    if (err.message !== 'unauthorized' || retried) return;
    retried = true;
    try {
      if (await (await getAuth()).refreshAccessToken()) sock.connect();
    } catch {
      // Not signed in any more: stay disconnected until the next sign-in.
    }
  });
  return sock;
}

export const useSocketClient = () => {
  if (!socket) {
    socket = createApiSocket({ autoConnect: false });
  }

  const connect = () => {
    if (!socket?.connected) {
      socket?.connect();
    }
  };

  const disconnect = () => {
    if (socket?.connected) {
      socket?.disconnect();
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- socket.io handlers are typed per event by the caller
  const on = (event: string, callback: (...args: any[]) => void) => {
    socket?.on(event, callback);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see on()
  const off = (event: string, callback?: (...args: any[]) => void) => {
    socket?.off(event, callback);
  };

  return {
    socket,
    connect,
    disconnect,
    on,
    off,
  };
};
