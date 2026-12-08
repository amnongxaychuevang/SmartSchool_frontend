<template>
  <!-- A page's main action. Phones/tablets in the parent/teacher app: an icon on the right of
       the app bar (the layout draws it; main.css hides this button there); computers, and
       layouts without an app bar (admin): this button, or a link when `to` is given. -->
  <NuxtLink v-if="to" :to="to" class="btn-primary app-bar-action">
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" :stroke-width="icon === 'plus' ? 2.25 : 2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="APP_BAR_ICONS[icon]" /></svg>
    {{ label }}
  </NuxtLink>
  <button
    v-else
    type="button"
    class="btn-primary app-bar-action"
    :disabled="disabled"
    @click="emit('click')"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" :stroke-width="icon === 'plus' ? 2.25 : 2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="APP_BAR_ICONS[icon]" /></svg>
    {{ label }}
  </button>
</template>

<script setup lang="ts">
import { inject, watchEffect, onBeforeUnmount } from 'vue';
import { APP_BAR_ACTION, APP_BAR_ICONS, type AppBarActionDef, type AppBarIcon } from '../composables/useAppBarAction';

const props = withDefaults(defineProps<{
  label: string;
  disabled?: boolean;
  icon?: AppBarIcon;
  /** Navigate instead of emitting click. */
  to?: string;
}>(), { disabled: false, icon: 'plus', to: undefined });
const emit = defineEmits<{ click: [] }>();

const slot = inject(APP_BAR_ACTION, null);
let mine: AppBarActionDef | null = null;

if (slot && import.meta.client) {
  watchEffect(() => {
    const to = props.to;
    mine = {
      label: props.label,
      icon: props.icon,
      disabled: props.disabled,
      onClick: () => (to ? navigateTo(to) : emit('click')),
    };
    slot.value = mine;
  });
  onBeforeUnmount(() => {
    if (slot.value === mine) slot.value = null;
  });
}
</script>
