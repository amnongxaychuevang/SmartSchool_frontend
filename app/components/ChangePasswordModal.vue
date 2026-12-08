<template>
  <!-- Computers. In the parent/teacher app the same form is its own screen (pages/<portal>/change-password). -->
  <AppModal :open="open" :title="$t('password.change_title')" size="sm" @update:open="emit('update:open', $event)">
    <!-- v-if: a fresh, empty form each time the dialog opens -->
    <ChangePasswordForm v-if="open" cancelable @done="emit('update:open', false)" @cancel="emit('update:open', false)" />
  </AppModal>
</template>

<script setup lang="ts">
import AppModal from './AppModal.vue';
import ChangePasswordForm from './ChangePasswordForm.vue';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>();
</script>
