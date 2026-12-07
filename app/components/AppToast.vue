<template>
  <!-- Self-closing notice from useToast(): a centred card (icon, title, message, OK) that
       closes by itself after ~2.5 s; the bar at the bottom shows the time left. -->
  <Teleport to="body">
    <Transition name="app-toast">
      <div v-if="current" :key="current.id" class="fixed inset-0 z-[125] flex items-center justify-center p-4 print:hidden">
        <div class="absolute inset-0 bg-ink/30" @click="dismiss(current.id)" />
        <div
          role="status"
          aria-live="polite"
          class="toast-card relative w-full max-w-sm panel-float !rounded-2xl overflow-hidden px-6 pt-7 pb-6 flex flex-col items-center text-center"
        >
          <div class="w-14 h-14 rounded-full grid place-items-center mb-4" :class="look.iconBox">
            <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path :d="look.icon" />
            </svg>
          </div>
          <h2 class="text-base font-bold text-ink leading-snug">{{ current.title || $t(`dialog.${current.type}`) }}</h2>
          <p class="mt-1.5 text-sm text-ink-muted leading-relaxed whitespace-pre-line break-words">{{ current.message }}</p>
          <button ref="okBtn" type="button" class="btn-primary w-full mt-6" @click="dismiss(current.id)">{{ $t('dialog.ok') }}</button>
          <!-- Time left before it closes by itself -->
          <span class="toast-countdown absolute bottom-0 left-0 h-1 w-full origin-left" :class="look.bar" :style="{ animationDuration: `${current.ms}ms` }" aria-hidden="true" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { toastState, useToast, type ToastType } from '../composables/useToast';

const { dismiss } = useToast();
const current = computed(() => toastState[toastState.length - 1] ?? null);
const okBtn = ref<HTMLButtonElement | null>(null);

const LOOKS: Record<ToastType, { icon: string; iconBox: string; bar: string }> = {
  success: { icon: 'M5 13l4 4L19 7', iconBox: 'bg-success-soft text-success', bar: 'bg-success/40' },
  error: { icon: 'M6 6l12 12M18 6L6 18', iconBox: 'bg-danger-soft text-danger', bar: 'bg-danger/40' },
  info: { icon: 'M12 8h.01M11 12h1v5h1', iconBox: 'bg-primary-soft text-primary-ink', bar: 'bg-primary/40' },
};
const look = computed(() => LOOKS[current.value?.type ?? 'info']);

// OK takes the focus, so Enter closes it from the keyboard; Escape closes it too.
watch(current, async (item) => {
  if (!item) return;
  await nextTick();
  okBtn.value?.focus({ preventScroll: true });
});
const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && current.value) dismiss(current.value.id);
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped>
.toast-countdown { animation-name: toast-countdown; animation-timing-function: linear; animation-fill-mode: forwards; }
@keyframes toast-countdown { from { transform: scaleX(1); } to { transform: scaleX(0); } }

.app-toast-enter-active, .app-toast-leave-active { transition: opacity 0.15s ease; }
.app-toast-enter-active .toast-card, .app-toast-leave-active .toast-card { transition: transform 0.15s ease; }
.app-toast-enter-from, .app-toast-leave-to { opacity: 0; }
.app-toast-enter-from .toast-card, .app-toast-leave-to .toast-card { transform: scale(0.96); }

@media (prefers-reduced-motion: reduce) {
  .toast-countdown { animation: none; }
  .app-toast-enter-from .toast-card, .app-toast-leave-to .toast-card { transform: none; }
}
</style>
