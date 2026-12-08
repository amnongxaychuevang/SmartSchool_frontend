<template>
  <EditProfileScreen back="/parent/profile" />
</template>

<script setup lang="ts">
// App: Profile → edit (names, phone, email).
import EditProfileScreen from '../../../components/EditProfileScreen.vue';

definePageMeta({
  layout: 'parent',
  subPage: { titleKey: 'profile.edit', back: '/parent/profile' },
});
</script>
