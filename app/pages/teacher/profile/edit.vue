<template>
  <EditProfileScreen back="/teacher/profile" />
</template>

<script setup lang="ts">
// App: Profile → edit (names, phone, email).
import EditProfileScreen from '../../../components/EditProfileScreen.vue';

definePageMeta({
  layout: 'teacher',
  subPage: { titleKey: 'profile.edit', back: '/teacher/profile' },
});
</script>
