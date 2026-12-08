import { defineStore } from 'pinia';
import type { User } from '../../domain/models/User';
import { LoginUseCase } from '../use-cases/auth/LoginUseCase';
import { FetchMeUseCase } from '../use-cases/auth/FetchMeUseCase';
import { authRepository } from '../../infrastructure/api/AuthRepository';
import { getErrorMessage, isNetworkError } from '../../utils/errors';
import { useModulesStore } from './modules';
import { unsubscribeThisDevice } from '../../utils/webPush';

// Wire use cases with the concrete repository implementation.
// In tests, you can swap authRepository with a mock.
const loginUseCase = new LoginUseCase(authRepository);
const fetchMeUseCase = new FetchMeUseCase(authRepository);

// "Remember me" on: the cookies outlive the browser (30 days, as the server's
// refresh token does). Off: session cookies, gone when the browser closes; the
// server also caps that session at 12 hours. The `auth_persist` marker records
// the choice so a refresh re-sets the cookies the same way.
const PERSIST_MAX_AGE = 60 * 60 * 24 * 30;
const ACCESS_MAX_AGE = 60 * 30;
function authCookies(persistent: boolean) {
  return {
    auth: useCookie<string | null>('auth_token', persistent ? { maxAge: ACCESS_MAX_AGE } : {}),
    refresh: useCookie<string | null>('refresh_token', persistent ? { maxAge: PERSIST_MAX_AGE } : {}),
    persist: useCookie<string | null>('auth_persist', { maxAge: PERSIST_MAX_AGE }),
  };
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    token: null as string | null, // will be loaded from cookie in init action
    loading: false,
    error: null as string | null,
    // True once the session has been restored from cookies for this app load
    // (on the server during SSR, then carried to the client in the Pinia state).
    initialized: false,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    userRole: (state) => state.user?.role ?? null,
    portal: (state) => state.user?.portal ?? null,
    permissions: (state): string[] => state.user?.permissions ?? [],
  },



  actions: {
    // Called once per app load by the auth.global middleware.
    // Loads the token from the cookie and optionally fetches the current user.
    // The access token is short-lived (15 min) — if it's missing/expired but a
    // refresh token is still on hand, silently exchange it before giving up.
    async init() {
      this.initialized = true;
      const cookie = useCookie<string>('auth_token');
      this.token = cookie.value ?? null;

      if (!this.token) {
        // The refresh response already carries the user, so there is no
        // follow-up /auth/me call — during SSR that call would still read the
        // old (missing) cookie from the request and fail with a 401.
        await this.refreshAccessToken();
        return;
      }

      try {
        await this.fetchUser();
      } catch {
        // If fetching fails, clear auth state safely.
        this.logout();
      }
    },
    async login(phoneOrEmail: string, password: string, rememberMe = false) {
      this.loading = true;
      this.error = null;
      // Cookie refs before the await (see refreshAccessToken).
      const cookies = authCookies(rememberMe);
      try {
        const { token, refreshToken, user } = await loginUseCase.execute(phoneOrEmail, password, rememberMe);

        this.token = token;
        this.user = user;
        this.initialized = true;
        // Cookie lifetime intentionally outlives the JWT's own 15-min expiry —
        // the server is still the source of truth on validity; an expired JWT
        // sitting in the cookie just means the next request triggers a refresh.
        cookies.auth.value = token;
        cookies.refresh.value = refreshToken;
        cookies.persist.value = rememberMe ? '1' : null;

        return user;
      } catch (err) {
        // Network failures are shown as a popup by the login page, not inline
        // (the raw "[POST] ...: <no response> Failed to fetch" means nothing to users).
        this.error = isNetworkError(err) ? null : getErrorMessage(err);
        throw err;
      } finally {
        this.loading = false;
      }
    },

    // Exchanges the refresh-token cookie for a new access token. Returns
    // false (without throwing) if there's no refresh token or it's no longer
    // valid — callers treat that as "not logged in", not as an error.
    async refreshAccessToken(): Promise<boolean> {
      // Take the cookie refs before awaiting: during SSR the Nuxt context is
      // gone after an `await`, and useCookie() would throw there.
      const persistent = useCookie<string | null>('auth_persist').value === '1';
      const { auth: authCookie, refresh: refreshCookie, persist: persistCookie } = authCookies(persistent);
      if (!refreshCookie.value) return false;

      try {
        const { token, refreshToken, user } = await authRepository.refresh(refreshCookie.value);
        this.token = token;
        this.user = user;
        authCookie.value = token;
        refreshCookie.value = refreshToken;
        return true;
      } catch (err) {
        // The server already rejected this refresh token, so there is nothing
        // to revoke — just clear local state through the refs taken above.
        console.warn('Refresh token invalid/expired:', err);
        this.user = null;
        this.token = null;
        authCookie.value = null;
        refreshCookie.value = null;
        persistCookie.value = null;
        return false;
      }
    },

    async fetchUser() {
      if (!this.token) return null;

      // logout() uses useCookie(), which needs the Nuxt context that SSR
      // loses after an `await` — keep the app instance to restore it.
      const nuxtApp = tryUseNuxtApp();
      this.loading = true;
      try {
        this.user = await fetchMeUseCase.execute();
        return this.user;
      } catch (err) {
        console.error('Failed to fetch user:', getErrorMessage(err));
        // Token likely expired or invalid
        if (nuxtApp) nuxtApp.runWithContext(() => this.logout());
        else this.logout();
      } finally {
        this.loading = false;
      }
    },

    logout() {
      // Revoke the refresh token server-side (best-effort — AuthRepository
      // swallows its own errors, this call is fire-and-forget by design).
      const refreshCookie = useCookie<string>('refresh_token');
      void authRepository.logout(refreshCookie.value);
      // This phone stops getting the signed-out user's notifications (the token still works here).
      if (import.meta.client) {
        void unsubscribeThisDevice(useRuntimeConfig().public.apiBaseUrl as string, this.token ?? useCookie<string>('auth_token').value ?? null);
      }

      // Clear client‑side auth state (and the school's modules, loaded again at the next sign-in)
      useModulesStore().reset()
      this.user = null
      this.token = null
      useCookie('auth_token').value = null
      useCookie('refresh_token').value = null
      useCookie('auth_persist').value = null

      // Remove any leftover token copies from storage (client side only)
      if (import.meta.client) {
        try {
          localStorage.removeItem('auth_token')
          sessionStorage.clear()
        } catch {
          // Storage can be unavailable (private mode, blocked site data) — nothing to clear then.
        }
      }
    },
  },
});
