<script setup lang="ts">
/**
 * The shared look of the date, month and time boxes (use DateInput, MonthInput or
 * TimeInput, not this directly). The value is shown the school's way — "8 ທັນວາ 2026",
 * "ທັນວາ 2026", "14:30" — whatever the browser's own format would be, and a click
 * anywhere opens the device's picker. The native input sits invisibly on top, so
 * keyboard entry, labels (id/for), required and min/max all still work.
 *
 * `class` sizes the box; every other attribute (id, required, min, max, disabled,
 * aria-label, @change...) goes to the native input.
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{
  modelValue: string | null | undefined;
  type: 'date' | 'month' | 'time';
  placeholder?: string;
  /** Show an (x) to empty the box — for optional dates. */
  clearable?: boolean;
}>(), { placeholder: undefined, clearable: false });
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const { t } = useI18n();
const f = useFormat();
const attrs = useAttrs();
const input = ref<HTMLInputElement | null>(null);

const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const disabled = computed(() => attrs.disabled !== undefined && attrs.disabled !== false);

const shown = computed(() => {
  const v = props.modelValue;
  if (!v) return '';
  if (props.type === 'date') return f.dateFull(v);
  if (props.type === 'month') return f.monthYear(v);
  return v.slice(0, 5);
});

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}

// Desktop browsers open the calendar only from their small icon; open it from anywhere.
function open() {
  if (disabled.value) return;
  try { input.value?.showPicker?.(); } catch { /* not allowed here (e.g. inside a cross-origin frame) */ }
}

function clear() {
  emit('update:modelValue', '');
  if (input.value) {
    input.value.value = '';
    input.value.dispatchEvent(new Event('change', { bubbles: true }));
    input.value.focus();
  }
}

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <div
    class="input-field relative flex items-center gap-2 cursor-pointer focus-within:!border-primary focus-within:[box-shadow:var(--focus-ring)]"
    :class="[type === 'time' ? 'min-w-[6.5rem]' : 'min-w-[9.5rem]', attrs.class, disabled ? 'opacity-60 !cursor-not-allowed' : '']"
  >
    <span class="flex-1 min-w-0 truncate tnum" :class="shown ? '' : 'text-ink-placeholder'">
      {{ shown || placeholder || t(`picker.${type}`) }}
    </span>
    <button
      v-if="clearable && modelValue && !disabled"
      type="button"
      class="relative z-10 -mr-1 shrink-0 rounded p-0.5 text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      :aria-label="t('common.clear')"
      @click.stop="clear"
    >
      <svg aria-hidden="true" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
    </button>
    <svg v-else aria-hidden="true" class="h-4 w-4 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
      <path v-if="type === 'time'" stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
      <path v-else stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
    <input
      ref="input"
      v-bind="inputAttrs"
      :type="type"
      :value="modelValue || ''"
      class="picker-native absolute inset-0 h-full w-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      @input="onInput"
      @click="open"
    >
  </div>
</template>
