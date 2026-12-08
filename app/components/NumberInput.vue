<script setup lang="ts">
/**
 * A number box that shows thousands separators while typing ("1,500,000").
 *
 *   <NumberInput v-model="form.amount" :min="1000" required />
 *   <NumberInput v-model="score" :decimals="1" :min="1" :max="10" />
 *
 * The model is a number, or null when the box is empty. Every attribute (id, class,
 * placeholder, required, aria-*, @keydown...) goes to the <input>, so it drops in
 * where <input type="number" class="input-field"> was. min/max are checked like the
 * native number box: the form will not submit and shows a message.
 */
const props = withDefaults(defineProps<{
  modelValue: number | string | null | undefined;
  /** Digits allowed after the decimal point (0 = whole numbers). */
  decimals?: number;
  min?: number | string;
  max?: number | string;
}>(), { decimals: 0, min: undefined, max: undefined });
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>();

const { t } = useI18n();
const input = ref<HTMLInputElement | null>(null);

const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** "1234567.5" → "1,234,567.5" (keeps a trailing "." or "0" while typing). */
function format(raw: string) {
  const negative = raw.startsWith('-');
  const [whole = '', frac] = raw.replace('-', '').split('.');
  const head = whole === '' && frac !== undefined ? '0' : group(whole.replace(/^0+(?=\d)/, ''));
  return `${negative ? '-' : ''}${head}${frac !== undefined ? `.${frac}` : ''}`;
}

/** Keep digits, one leading minus (when min allows it) and one point (when decimals > 0). */
function clean(text: string) {
  const allowNegative = props.min !== undefined && Number(props.min) < 0;
  let out = '';
  let point = false;
  for (const [i, ch] of [...text].entries()) {
    if (/\d/.test(ch)) out += ch;
    else if (ch === '-' && i === 0 && allowNegative) out += ch;
    else if ((ch === '.') && props.decimals > 0 && !point) { out += ch; point = true; }
  }
  const [whole, frac] = out.split('.');
  return frac !== undefined ? `${whole}.${frac.slice(0, props.decimals)}` : out;
}

const toText = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) ? format(String(Number(n.toFixed(props.decimals)))) : '';
};

const text = ref(toText(props.modelValue));
// Outside changes (form reset, loaded record) replace the text; our own echo does not.
watch(() => props.modelValue, (value) => {
  const current = clean(text.value);
  const same = value === null || value === undefined || value === '' ? current === '' : Number(current) === Number(value);
  if (!same) text.value = toText(value);
});

function validate() {
  const el = input.value;
  if (!el) return;
  const raw = clean(el.value);
  const n = Number(raw);
  let message = '';
  if (raw !== '' && raw !== '-' && Number.isFinite(n)) {
    if (props.min !== undefined && props.min !== '' && n < Number(props.min)) message = t('number_input.min', { n: format(String(props.min)) });
    else if (props.max !== undefined && props.max !== '' && n > Number(props.max)) message = t('number_input.max', { n: format(String(props.max)) });
  }
  el.setCustomValidity(message);
}

function onInput(event: Event) {
  const el = event.target as HTMLInputElement;
  const caret = el.selectionStart ?? el.value.length;
  // How many meaningful characters sat before the caret, so it can be put back after regrouping.
  const before = clean(el.value.slice(0, caret)).length;
  const raw = clean(el.value);
  const shown = format(raw);
  el.value = shown;
  text.value = shown;
  let pos = 0;
  let seen = 0;
  while (pos < shown.length && seen < before) { if (shown[pos] !== ',') seen++; pos++; }
  el.setSelectionRange(pos, pos);
  const n = Number(raw);
  emit('update:modelValue', raw === '' || raw === '-' || raw === '.' || !Number.isFinite(n) ? null : n);
  validate();
}

// Tidy "1,500." → "1,500" when leaving the box.
function onBlur() {
  text.value = toText(clean(text.value) === '' ? null : Number(clean(text.value)));
}

watch(() => [props.min, props.max], validate);
onMounted(validate);
defineExpose({ focus: () => input.value?.focus(), select: () => input.value?.select() });
</script>

<template>
  <input
    ref="input"
    type="text"
    :inputmode="decimals > 0 || (min !== undefined && Number(min) < 0) ? 'decimal' : 'numeric'"
    autocomplete="off"
    class="tnum"
    :value="text"
    @input="onInput"
    @blur="onBlur"
  >
</template>
