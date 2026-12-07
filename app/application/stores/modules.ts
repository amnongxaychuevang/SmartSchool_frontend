import { defineStore } from 'pinia';
import { useApiClient } from '../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../infrastructure/api/endpoints';
import type { ApiResponse } from '../../infrastructure/api/types';
import { ALL_MODULES_ON, effectiveModules, isPathEnabled, isPermissionEnabled, type ModuleKey, type ModuleSettings } from '../../domain/modules';

/**
 * The school's optional modules (Settings → Modules), loaded once per sign-in by
 * the route middleware. Until loaded, everything counts as on: the server still
 * refuses a module that is off.
 */
export const useModulesStore = defineStore('modules', {
  state: () => ({
    modules: { ...ALL_MODULES_ON } as ModuleSettings,
    loaded: false,
  }),

  getters: {
    isOn: (state) => (key: ModuleKey) => state.modules[key],
    pageEnabled: (state) => (path: string) => isPathEnabled(path, state.modules),
    permissionEnabled: (state) => (permission: string) => isPermissionEnabled(permission, state.modules),
  },

  actions: {
    async ensure() {
      if (this.loaded) return;
      try {
        const res = await useApiClient()<ApiResponse<{ modules: ModuleSettings }>>(API_ENDPOINTS.modules);
        this.set(res.data.modules);
      } catch (err) {
        // Menus stay complete; the server still refuses a module that is off.
        console.warn('Could not load modules:', err);
      }
    },

    /** After loading, or after Settings saved a change. */
    set(saved: Partial<Record<string, unknown>> | null | undefined) {
      this.modules = effectiveModules(saved);
      this.loaded = true;
    },

    /** On sign-out, so the next account loads its school's modules afresh. */
    reset() {
      this.modules = { ...ALL_MODULES_ON };
      this.loaded = false;
    },
  },
});
