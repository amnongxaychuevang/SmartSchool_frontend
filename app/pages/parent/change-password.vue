<template>
  <ChangePasswordScreen back="/parent" />
</template>

<script setup lang="ts">
// App: "More" → change password opens this screen. Computers use the dialog (ChangePasswordModal).
import ChangePasswordScreen from '../../components/ChangePasswordScreen.vue';

definePageMeta({
  layout: 'parent',
  subPage: { titleKey: 'password.change_title', back: '/parent' },
});
</script>
