<template>
  <NotificationsScreen />
</template>

<script setup lang="ts">
// Phones: the bell opens this screen (back arrow, no tab bar). Computers use the bell's dropdown.
import NotificationsScreen from '../../components/notifications/NotificationsScreen.vue';

definePageMeta({
  layout: 'teacher',
  subPage: { titleKey: 'notifications.title', back: '/teacher' },
});
</script>
