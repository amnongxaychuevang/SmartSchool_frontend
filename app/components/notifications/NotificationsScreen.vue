<template>
  <!-- The notifications page body shared by the parent and teacher portals. -->
  <div class="flex flex-col gap-3">
    <h1 class="page-title text-2xl font-bold text-ink">{{ $t('notifications.title') }}</h1>

    <!-- Push not turned on for this device yet -->
    <div v-if="permission === 'default'" class="panel flex items-center justify-between gap-3 px-4 py-3 bg-warning-soft border-warning-line">
      <span class="text-sm text-warning">{{ $t('notifications.enable_push_prompt') }}</span>
      <button type="button" class="btn-primary h-9 px-3 text-sm shrink-0" @click="requestPermission">{{ $t('notifications.enable') }}</button>
    </div>

    <section class="panel overflow-hidden">
      <NotificationList />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import NotificationList from './NotificationList.vue';
import { useNotificationsStore } from '../../application/stores/notifications';
import { usePushNotifications } from '../../composables/usePushNotifications';

const { t } = useI18n();
const store = useNotificationsStore();
const { permission, requestPermission } = usePushNotifications();
useHead({ title: computed(() => t('notifications.title')) });

onMounted(() => {
  store.fetchList().catch(() => {});
});
</script>
