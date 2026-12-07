<template>
  <div class="flex flex-col gap-6 page-enter lg:h-[calc(100dvh-6rem)]">
    <PageHeader
      :title="$t('settings.permissions_title')"
      :subtitle="$t('settings.permissions_subtitle')"
    >
      <span v-if="dirtyRoles.length" class="text-xs text-warning">{{ $t('permissions_ui.unsaved') }}</span>
      <button type="button" class="btn-secondary" @click="openCreate">{{ $t('permissions_ui.new_role') }}</button>
      <button type="button" class="btn-primary" :disabled="saving || !dirtyRoles.length" @click="savePermissions">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
        {{ saving ? $t('common.saving') : $t('settings.save_rules') }}
      </button>
    </PageHeader>

    <div v-if="loadError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm flex items-center justify-between gap-4">
      <span>{{ $t('settings_ui.load_error') }}: {{ loadError }}</span>
      <button type="button" class="btn-secondary" @click="load()">{{ $t('common.refresh') }}</button>
    </div>
    <p v-if="saveError" role="alert" class="panel border-danger-line bg-danger-soft text-danger px-4 py-3 text-sm">{{ saveError }}</p>

    <LoadingSpinner v-if="loading" />

    <template v-else-if="matrixRoles.length">
      <!-- On a large screen the table fills the rest of the viewport and scrolls inside -->
      <div class="panel overflow-auto max-h-[70vh] lg:max-h-none lg:flex-1 lg:min-h-0">
        <table class="data-table w-full">
          <thead class="sticky top-0 z-10 bg-surface">
            <tr>
              <th class="sticky left-0 z-20 bg-surface min-w-[240px]">{{ $t('permissions_ui.permission') }}</th>
              <th v-for="role in matrixRoles" :key="role.roleId" class="text-center min-w-[120px] normal-case tracking-normal">
                <!-- Role name, then its delete button on the same line. A role still in use cannot be deleted; its button says so -->
                <div class="inline-flex items-center justify-center gap-1">
                  <span class="text-xs font-bold text-ink">{{ roleName(role) }}</span>
                  <IconButton v-if="!role.isSystem" icon="delete" size="sm" :label="role.userCount > 0 ? $t('permissions_ui.delete_in_use') : $t('common.delete')" :disabled="role.userCount > 0" @click="confirmDelete(role)" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            <template v-for="(keys, group) in visibleGroups" :key="group">
              <tr class="bg-surface-2">
                <td :colspan="matrixRoles.length + 1" class="sticky left-0 text-[11px] font-bold uppercase tracking-wide text-primary">
                  {{ $t(`permissions_ui.groups.${group}`) }}
                </td>
              </tr>
              <tr v-for="key in keys" :key="key" class="hover:bg-surface-2/60">
                <td class="sticky left-0 bg-surface">{{ $t(`permissions_ui.perm.${permKey(key)}`) }}</td>
                <td v-for="role in matrixRoles" :key="role.roleId" class="text-center">
                  <input
                    type="checkbox"
                    class="h-4 w-4 accent-primary cursor-pointer disabled:cursor-not-allowed"
                    :checked="isGranted(role, key)"
                    :disabled="role.isSystem"
                    :aria-label="`${roleName(role)}: ${$t(`permissions_ui.perm.${permKey(key)}`)}`"
                    @change="toggle(role, key)"
                  >
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </template>

    <!-- New staff role -->
    <AppModal v-model:open="createOpen" :title="$t('permissions_ui.new_role')" :subtitle="$t('permissions_ui.new_role_hint')" size="sm">
      <form id="role-create-form" class="flex flex-col gap-4" @submit.prevent="createRole">
        <FormField class="flex flex-col gap-1.5" :label="$t('permissions_ui.name_lo')" required for="role-name-lo">
          <input id="role-name-lo" v-model="createForm.nameLo" type="text" required maxlength="100" class="input-field">
        </FormField>
        <FormField class="flex flex-col gap-1.5" :label="$t('permissions_ui.name_en')" required for="role-name-en">
          <input id="role-name-en" v-model="createForm.nameEn" type="text" required maxlength="100" class="input-field">
        </FormField>
        <p v-if="createError" role="alert" class="text-sm text-danger">{{ createError }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn-secondary" @click="createOpen = false"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> {{ $t('common.cancel') }}</button>
        <button type="submit" form="role-create-form" class="btn-primary" :disabled="creating">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
          {{ creating ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import type { Role } from '../../../domain/models/School';
import type { ApiResponse } from '../../../infrastructure/api/types';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { useModulesStore } from '../../../application/stores/modules';

interface RoleAccess extends Role {
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

definePageMeta({ layout: 'admin' });
const { t, locale } = useI18n();
useHead({ title: () => t('page_titles.permissions') });

const api = useApiClient();
const dialog = useDialog();
const toast = useToast();

const roles = ref<RoleAccess[]>([]);
const groups = ref<Record<string, string[]>>({});
// Unsaved edits per role id; a role without an entry is unchanged.
const drafts = ref<Record<number, Set<string>>>({});
const loading = ref(true);
const loadError = ref('');
const saving = ref(false);
const saveError = ref('');

// Permissions of modules the school turned off are left out (kept on the roles as they are).
const modulesStore = useModulesStore();
const visibleGroups = computed(() => Object.fromEntries(
  Object.entries(groups.value)
    .map(([group, keys]) => [group, keys.filter((k) => modulesStore.permissionEnabled(k))] as const)
    .filter(([, keys]) => keys.length > 0),
));

// Teacher and parent portals are scoped by role, not by permission, so only
// admin-portal roles belong in the matrix.
const matrixRoles = computed(() => roles.value.filter((r) => (r.portal ?? 'admin') === 'admin'));

const roleName = (role: Role) => (locale.value === 'lo' ? role.nameLo : role.nameEn) || role.code;
// i18n keys cannot contain dots, so "students.view" is stored as "students_view".
const permKey = (key: string) => key.replace(/\./g, '_');

const isGranted = (role: RoleAccess, key: string) => (drafts.value[role.roleId] ?? new Set(role.permissions)).has(key);

const toggle = (role: RoleAccess, key: string) => {
  const next = new Set(drafts.value[role.roleId] ?? role.permissions);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  drafts.value = { ...drafts.value, [role.roleId]: next };
};

const dirtyRoles = computed(() =>
  matrixRoles.value.filter((role) => {
    const draft = drafts.value[role.roleId];
    return draft && (draft.size !== role.permissions.length || role.permissions.some((p) => !draft.has(p)));
  }),
);

const load = async () => {
  loading.value = true;
  loadError.value = '';
  try {
    const [rolesRes, catalogRes] = await Promise.all([
      api<ApiResponse<RoleAccess[]>>(API_ENDPOINTS.roles.list),
      api<ApiResponse<{ groups: Record<string, string[]> }>>(API_ENDPOINTS.roles.permissions),
    ]);
    roles.value = rolesRes.data;
    groups.value = catalogRes.data.groups;
    drafts.value = {};
  } catch (err) {
    loadError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
};

onMounted(load);

const savePermissions = async () => {
  saving.value = true;
  saveError.value = '';
  try {
    for (const role of dirtyRoles.value) {
      const permissions = [...drafts.value[role.roleId]!];
      await api(`${API_ENDPOINTS.roles.list}/${role.roleId}`, { method: 'PUT', body: { permissions } });
      role.permissions = permissions;
    }
    drafts.value = {};
    toast.success(t('settings_ui.permissions_saved'));
  } catch (err) {
    saveError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    saving.value = false;
  }
};

// ── Create / delete staff roles ──
const createOpen = ref(false);
const creating = ref(false);
const createError = ref('');
const createForm = reactive({ nameEn: '', nameLo: '' });

const openCreate = () => {
  Object.assign(createForm, { nameEn: '', nameLo: '' });
  createError.value = '';
  createOpen.value = true;
};

const createRole = async () => {
  creating.value = true;
  createError.value = '';
  try {
    const res = await api<ApiResponse<{ role: RoleAccess }>>(API_ENDPOINTS.roles.list, {
      method: 'POST',
      body: { ...createForm, permissions: [] },
    });
    roles.value = [...roles.value, { ...res.data.role, userCount: 0, permissions: [] }];
    createOpen.value = false;
  } catch (err) {
    createError.value = getErrorMessage(err, t('settings_ui.save_error'));
  } finally {
    creating.value = false;
  }
};

const confirmDelete = (role: RoleAccess) => {
  dialog.confirm({
    title: t('permissions_ui.delete_title'),
    message: t('permissions_ui.delete_confirm', { name: roleName(role) }),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    successMessage: t('toast.deleted', { name: t('entity.role') }),
    onConfirm: async () => {
      await api(`${API_ENDPOINTS.roles.list}/${role.roleId}`, { method: 'DELETE' });
      roles.value = roles.value.filter((r) => r.roleId !== role.roleId);
      const { [role.roleId]: _removed, ...rest } = drafts.value;
      drafts.value = rest;
    },
  });
};
</script>
