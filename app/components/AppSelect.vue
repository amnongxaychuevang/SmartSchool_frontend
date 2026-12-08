<template>
  <div class="relative inline-block" :class="wrapperClass || 'w-full'">
    <button
      :id="id"
      ref="triggerRef"
      type="button"
      role="combobox"
      :aria-expanded="open"
      :aria-label="ariaLabel"
      :disabled="disabled"
      v-bind="buttonAttrs"
      :class="[
        'input-field flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        open ? 'border-[rgb(var(--primary))] shadow-[var(--focus-ring)]' : '',
        triggerClass,
      ]"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <span class="truncate" :class="[isPlaceholder ? 'text-ink-placeholder' : '', showClear ? 'pr-6' : '']">
        {{ displayLabel || placeholder || '—' }}
      </span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150"
        :class="open ? 'rotate-180 text-primary' : ''"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <!-- Clear (clearable only): a sibling, not inside the trigger, since a button can't hold a button -->
    <button
      v-if="showClear"
      type="button"
      class="absolute right-8 top-1/2 -translate-y-1/2 h-6 w-6 grid place-items-center rounded-full text-ink-subtle hover:text-danger hover:bg-surface-2 transition-colors"
      :aria-label="$t('common.clear')"
      :title="$t('common.clear')"
      @click.stop="clear"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>

    <!-- Hidden input for native HTML5 required validation -->
    <input
      v-if="required"
      tabindex="-1"
      :value="hasSelection ? String(currentValue) : ''"
      required
      class="sr-only pointer-events-none"
      aria-hidden="true"
      @invalid.prevent="openMenu"
    >

    <Teleport to="body">
      <div
        v-if="open"
        ref="menuRef"
        role="listbox"
        :style="menuStyle"
        class="fixed z-[9999] panel-float py-1 flex flex-col overflow-hidden"
        @mousedown.stop
      >
        <div v-if="showSearch" class="relative px-2 pt-1 pb-1.5 border-b border-line">
          <input
            ref="searchRef"
            v-model="query"
            type="text"
            class="input-field !min-h-8 !py-1 !pr-8 text-xs"
            :placeholder="$t('common.search') + '…'"
            @keydown="onMenuKeydown"
          >
          <InputClearButton v-if="query" class="!right-3.5 !top-[calc(50%-1px)]" @clear="clearQuery" />
        </div>

        <ul class="max-h-60 overflow-y-auto scrollbar-thin py-0.5">
          <li
            v-for="(opt, idx) in filteredOptions"
            :key="`${idx}:${String(opt.value)}`"
            role="option"
            :aria-selected="isSelected(opt)"
            :aria-disabled="opt.disabled || undefined"
            :class="[
              'px-3 py-1.5 text-sm flex items-center justify-between gap-2 transition-colors select-none',
              opt.disabled
                ? 'text-ink-subtle opacity-60 cursor-not-allowed'
                : 'cursor-pointer hover:bg-primary-soft/60',
              isSelected(opt) && !opt.disabled ? 'bg-primary-soft text-primary-ink font-semibold' : 'text-ink',
              idx === activeIdx && !opt.disabled && !isSelected(opt) ? 'bg-surface-2' : '',
            ]"
            @click="!opt.disabled && selectOption(opt)"
            @mouseenter="activeIdx = idx"
          >
            <span class="truncate">{{ opt.label }}</span>
            <svg
              v-if="isSelected(opt) && !opt.disabled"
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4 shrink-0 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.2"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </li>
          <li v-if="filteredOptions.length === 0" class="px-3 py-3 text-xs text-ink-subtle text-center">
            —
          </li>
        </ul>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  Text,
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  useAttrs,
  useSlots,
  watch,
  type VNode,
} from 'vue';

defineOptions({ inheritAttrs: false });

interface SelectOption {
  value: unknown;
  label: string;
  disabled: boolean;
}

const props = withDefaults(
  defineProps<{
    modelValue?: unknown;
    value?: unknown;
    modelModifiers?: { number?: boolean };
    disabled?: boolean;
    required?: boolean;
    placeholder?: string;
    searchable?: boolean;
    id?: string;
    ariaLabel?: string;
    /**
     * The × that resets the field. On by default whenever the field has an empty state:
     * a first option that is a placeholder ('' / null / 0 / 'all', or disabled), or a
     * `placeholder` prop. Pass :clearable="false" to hide it.
     */
    clearable?: boolean;
    /** What × resets to; defaults to the placeholder option's value (or null). */
    clearValue?: unknown;
  }>(),
  {
    modelValue: undefined,
    value: undefined,
    modelModifiers: undefined,
    disabled: false,
    required: false,
    placeholder: '',
    searchable: undefined,
    id: undefined,
    ariaLabel: undefined,
    clearable: undefined,
    clearValue: undefined,
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', val: unknown): void;
  (e: 'change', ev: Event): void;
}>();

const attrs = useAttrs();
const slots = useSlots();

const triggerClass = computed(() => attrs.class);
const wrapperClass = computed(() => {
  const cls = String(attrs.class ?? '');
  // Mirror width utility classes on the wrapper so flex/grid sizing behaves like <select>
  const widths = cls
    .split(/\s+/)
    .filter((c) => /^(?:sm:|md:|lg:|xl:|2xl:)?(?:w-|min-w-|max-w-|flex-1)/.test(c));
  return widths.join(' ');
});
const buttonAttrs = computed(() => {
  // aria-label is a declared prop (ariaLabel) and bound on the button directly
  const { class: _c, ...rest } = attrs;
  return rest;
});

function extractText(children: unknown): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(extractText).join('');
  if (children && typeof children === 'object' && 'children' in (children as VNode)) {
    return extractText((children as VNode).children);
  }
  return '';
}

function collectOptions(nodes: VNode[] | undefined, out: SelectOption[]) {
  if (!nodes) return;
  for (const node of nodes) {
    if (!node || node.type === Comment) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      collectOptions(node.children as VNode[], out);
    } else if (node.type === 'option') {
      const p = node.props ?? {};
      const label = extractText(node.children).replace(/\s+/g, ' ').trim();
      const val = 'value' in p ? p.value : label;
      const isDisabled = p.disabled === '' || p.disabled === true || p.disabled === 'disabled';
      out.push({ value: val, label, disabled: isDisabled });
    } else if (node.type === 'optgroup' && Array.isArray(node.children)) {
      collectOptions(node.children as VNode[], out);
    } else if (node.type !== Text && Array.isArray(node.children)) {
      collectOptions(node.children as VNode[], out);
    }
  }
}

const parsedOptions = computed<SelectOption[]>(() => {
  const out: SelectOption[] = [];
  collectOptions(slots.default?.(), out);
  return out;
});

const currentValue = computed(() =>
  props.modelValue !== undefined ? props.modelValue : props.value,
);

const isSelected = (opt: SelectOption) => {
  if (opt.value === currentValue.value) return true;
  if (opt.value != null && currentValue.value != null) {
    return String(opt.value) === String(currentValue.value);
  }
  return false;
};

const selectedOption = computed(() => parsedOptions.value.find(isSelected) ?? null);
const hasSelection = computed(() => {
  const v = currentValue.value;
  return v !== undefined && v !== null && v !== '' && v !== 0;
});
const isPlaceholder = computed(() => !selectedOption.value || selectedOption.value.disabled);
const displayLabel = computed(() => selectedOption.value?.label ?? '');
// The value that means "nothing picked": the placeholder option's, else null when a placeholder prop is shown.
const EMPTY_VALUES = new Set(['', 'null', '0', 'all']);
const emptyState = computed<{ value: unknown } | null>(() => {
  if (props.clearValue !== undefined) return { value: props.clearValue };
  const first = parsedOptions.value[0];
  if (first && (first.disabled || first.value == null || EMPTY_VALUES.has(String(first.value)))) {
    return { value: first.value ?? null };
  }
  if (props.placeholder) return { value: null };
  return null;
});
const isEmptyValue = (v: unknown) => v == null || v === '' || String(v) === String(emptyState.value?.value);
const showClear = computed(
  () => props.clearable !== false && !props.disabled && emptyState.value !== null
    // only once a real option is picked (e.g. not a model of 0 that matches no option)
    && !isPlaceholder.value && !isEmptyValue(currentValue.value),
);

function clear() {
  closeMenu();
  const value = emptyState.value?.value ?? null;
  emit('update:modelValue', value);
  emit('change', { target: { value } } as unknown as Event);
}

const open = ref(false);
const query = ref('');
const activeIdx = ref(0);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const searchRef = ref<HTMLInputElement | null>(null);

const showSearch = computed(() =>
  props.searchable !== undefined ? props.searchable : parsedOptions.value.length > 8,
);

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return parsedOptions.value;
  return parsedOptions.value.filter((o) => o.label.toLowerCase().includes(q));
});

const menuStyle = ref<Record<string, string>>({});

function updatePosition() {
  const el = triggerRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const openAbove = spaceBelow < 230 && rect.top > spaceBelow;
  const maxW = Math.min(Math.max(rect.width, 320), window.innerWidth - 16);
  const alignRight = rect.left + Math.max(rect.width, 220) > window.innerWidth - 8 && rect.right >= 180;
  menuStyle.value = {
    ...(alignRight
      ? { right: `${Math.max(8, window.innerWidth - rect.right)}px` }
      : { left: `${Math.max(8, rect.left)}px` }),
    minWidth: `${rect.width}px`,
    maxWidth: `${maxW}px`,
    ...(openAbove
      ? { bottom: `${window.innerHeight - rect.top + 4}px` }
      : { top: `${rect.bottom + 4}px` }),
  };
}

async function openMenu() {
  if (props.disabled) return;
  query.value = '';
  updatePosition();
  open.value = true;
  activeIdx.value = Math.max(0, filteredOptions.value.findIndex(isSelected));
  await nextTick();
  if (showSearch.value) searchRef.value?.focus();
}

function clearQuery() {
  query.value = '';
  searchRef.value?.focus();
}

function closeMenu() {
  open.value = false;
  query.value = '';
}

function toggle() {
  if (open.value) closeMenu();
  else openMenu();
}

function selectOption(opt: SelectOption) {
  let nextVal = opt.value;
  if (props.modelModifiers?.number && typeof nextVal === 'string' && nextVal !== '') {
    const n = Number(nextVal);
    if (!Number.isNaN(n)) nextVal = n;
  }
  emit('update:modelValue', nextVal);
  emit('change', { target: { value: nextVal } } as unknown as Event);
  closeMenu();
  triggerRef.value?.focus();
}

function moveActive(step: number) {
  const list = filteredOptions.value;
  if (!list.length) return;
  let next = activeIdx.value;
  for (let i = 0; i < list.length; i++) {
    next = (next + step + list.length) % list.length;
    if (!list[next]?.disabled) {
      activeIdx.value = next;
      break;
    }
  }
}

function onTriggerKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (!open.value) openMenu();
    else if (e.key === 'Enter') {
      const opt = filteredOptions.value[activeIdx.value];
      if (opt && !opt.disabled) selectOption(opt);
    } else moveActive(e.key === 'ArrowUp' ? -1 : 1);
  } else if (e.key === 'Escape' && open.value) {
    e.preventDefault();
    closeMenu();
  }
}

function onMenuKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    moveActive(1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    moveActive(-1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const opt = filteredOptions.value[activeIdx.value];
    if (opt && !opt.disabled) selectOption(opt);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeMenu();
    triggerRef.value?.focus();
  }
}

function onDocMousedown(e: MouseEvent) {
  if (!open.value) return;
  const t = e.target as Node;
  if (triggerRef.value?.contains(t) || menuRef.value?.contains(t)) return;
  closeMenu();
}

function onViewportChange(e: Event) {
  if (!open.value) return;
  if (e.type === 'scroll' && menuRef.value?.contains(e.target as Node)) return;
  updatePosition();
}

watch(open, (isOpen) => {
  if (!import.meta.client) return;
  if (isOpen) {
    document.addEventListener('mousedown', onDocMousedown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
  } else {
    document.removeEventListener('mousedown', onDocMousedown);
    window.removeEventListener('resize', onViewportChange);
    window.removeEventListener('scroll', onViewportChange, true);
  }
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  document.removeEventListener('mousedown', onDocMousedown);
  window.removeEventListener('resize', onViewportChange);
  window.removeEventListener('scroll', onViewportChange, true);
});
</script>
