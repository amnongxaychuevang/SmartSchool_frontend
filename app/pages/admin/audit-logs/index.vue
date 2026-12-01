<template>
  <div class="flex flex-col gap-6">

    <div class="flex flex-wrap items-end gap-3">
      <div class="w-72">
        <label for="a-actor" class="block mb-1.5 text-xs font-semibold text-ink-muted">{{ $t('audit_admin.actor') }}</label>
        <UserPicker :key="pickerKey" v-model="actorId" input-id="a-actor" @update:model-value="apply" />
      </div>
      <AppSelect v-model="filters.action" class="input-field w-auto" :aria-label="$t('audit_admin.col_action')" @change="apply">
        <option value="">{{ $t('audit_admin.all_actions') }}</option>
        <option v-for="a in actions" :key="a" :value="a">{{ $t(`audit_admin.actions.${a}`) }}</option>
      </AppSelect>
      <AppSelect v-model="filters.entityType" class="input-field w-auto" :aria-label="$t('audit_admin.col_entity')" @change="apply">
        <option value="">{{ $t('audit_admin.all_entities') }}</option>
        <option v-for="e in entities" :key="e" :value="e">{{ $t(`audit_admin.entities.${e}`) }}</option>
      </AppSelect>
      <button v-if="hasFilters" type="button" class="p-2.5 rounded-lg text-slate-400 hover:text-danger hover:bg-danger-soft transition-colors self-end" :title="$t('audit_admin.clear')" @click="clearFilters">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <section class="panel overflow-hidden">
      <LoadingSpinner v-if="adminStore.auditLogsLoading" />
      <EmptyState v-else-if="!adminStore.auditLogs.length" :title="$t('audit_admin.empty')" />
      <div v-else class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-12 text-center">#</th>
              <th>{{ $t('audit_admin.col_time') }}</th>
              <th>{{ $t('audit_admin.col_actor') }}</th>
              <th>{{ $t('audit_admin.col_action') }}</th>
              <th>{{ $t('audit_admin.col_entity') }}</th>
              <th>{{ $t('audit_admin.col_detail') }}</th>
              <th>{{ $t('audit_admin.col_ip') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(log, index) in adminStore.auditLogs" :key="log.auditId">
              <td class="text-center text-ink-subtle tnum">{{ (adminStore.auditLogsPage - 1) * 15 + index + 1 }}</td>
              <td class="tnum whitespace-nowrap">{{ f.dateTime(log.createdAt) }}</td>
              <td>
                <span v-if="log.user" class="font-semibold">{{ locale === 'lo' ? log.user.fullNameLo : log.user.fullNameEn }}</span>
                <span v-else class="italic text-ink-subtle">{{ $t('audit_admin.unknown_actor') }}</span>
              </td>
              <td><span :class="actionBadge(log.action)">{{ te(`audit_admin.actions.${log.action}`) ? $t(`audit_admin.actions.${log.action}`) : log.action }}</span></td>
              <td>
                {{ te(`audit_admin.entities.${log.entityType}`) ? $t(`audit_admin.entities.${log.entityType}`) : log.entityType }}
                <span v-if="log.entityId" class="text-ink-subtle tnum">#{{ log.entityId }}</span>
              </td>
              <td class="max-w-xs truncate font-mono text-xs text-ink-subtle" :title="log.detail ? JSON.stringify(log.detail) : undefined">
                {{ log.detail ? JSON.stringify(log.detail) : '—' }}
              </td>
              <td class="font-mono text-xs text-ink-subtle">{{ log.ipAddress ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        :loading="adminStore.auditLogsLoading"
        :current-page="adminStore.auditLogsPage"
        :total-pages="totalPages"
        :total="adminStore.auditLogsTotal"
        :page-size="pageSize"
        @update:page="(page) => adminStore.fetchAuditLogs({ page, limit: pageSize })"
        @update:page-size="(size) => { pageSize = size; adminStore.fetchAuditLogs({ page: 1, limit: size }); }"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAdminStore } from '../../../application/stores/admin';

import LoadingSpinner from '../../../components/LoadingSpinner.vue';
import UserPicker from '../../../components/UserPicker.vue';
import { useFormat } from '../../../composables/useFormat';

definePageMeta({ layout: 'admin' });

const { t, te, locale } = useI18n();
const f = useFormat();
useHead({ title: () => t('audit_admin.title') });

const adminStore = useAdminStore();

// The values the backend writes (AuditAction enum; entity types used by the controllers).
const actions = ['login', 'login_failed', 'logout', 'create', 'update', 'delete', 'approve', 'reject', 'status_change', 'export'];
const entities = ['user', 'wallet', 'wallet_transaction', 'top_up_request', 'spending_limit', 'student', 'teacher', 'parent', 'card', 'report', 'teacher_leave'];

const actorId = ref<number | null>(null);
const pickerKey = ref(0); // remounts the picker to clear its text
const pageSize = ref(20);
const filters = reactive({ search: '', action: '', entityType: '' });
const totalPages = computed(() => Math.ceil(adminStore.auditLogsTotal / pageSize.value));
const hasFilters = computed(() => !!(filters.search || actorId.value || filters.action || filters.entityType));

onMounted(() => adminStore.fetchAuditLogs({ limit: pageSize.value }));
const apply = () => adminStore.fetchAuditLogs({ ...filters, userId: actorId.value ? String(actorId.value) : '', page: 1, limit: pageSize.value });
const clearFilters = () => {
  actorId.value = null;
  pickerKey.value++;
  Object.assign(filters, { search: '', action: '', entityType: '' });
  apply();
};

const actionBadge = (action: string) => {
  if (['login', 'approve', 'create'].includes(action)) return 'badge-success';
  if (['login_failed', 'delete', 'reject'].includes(action)) return 'badge-danger';
  if (['update', 'status_change'].includes(action)) return 'badge-warning';
  return 'badge-neutral';
};
</script>
