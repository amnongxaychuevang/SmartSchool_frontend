<template>
  <!-- App screen (back arrow + title in the top bar come from the layout's subPage) -->
  <section class="mx-auto w-full max-w-md">
    <div class="flex items-center gap-3">
      <span class="w-11 h-11 shrink-0 rounded-2xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20 flex items-center justify-center">
        <svg aria-hidden="true" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.04A11.96 11.96 0 013.6 6 12 12 0 003 9.75c0 5.6 3.82 10.3 9 11.62 5.18-1.33 9-6.03 9-11.62 0-1.31-.21-2.57-.6-3.75h-.15c-3.2 0-6.1-1.25-8.25-3.29z" /></svg>
      </span>
      <p class="text-sm leading-relaxed text-ink-muted">{{ $t('password.change_desc') }}</p>
    </div>

    <ChangePasswordForm class="mt-6" @done="goBack" />
  </section>
</template>

<script setup lang="ts">
import ChangePasswordForm from './ChangePasswordForm.vue';

const props = defineProps<{ back: string }>();
const router = useRouter();
// Back to where the user came from (the "More" sheet's page), else the portal home.
const goBack = () => (window.history.state?.back ? router.back() : navigateTo(props.back));
</script>
