<template>
  <ProfileScreen />
</template>

<script setup lang="ts">
// App: tapping the greeting in the top bar opens this screen.
import ProfileScreen from '../../../components/ProfileScreen.vue';

definePageMeta({
  layout: 'parent',
  subPage: { titleKey: 'profile.title', back: '/parent' },
});
</script>
