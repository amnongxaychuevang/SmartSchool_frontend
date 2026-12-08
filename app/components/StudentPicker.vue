<template>
  <div class="relative">
    <input
      :id="inputId"
      v-model="query"
      type="text"
      autocomplete="off"
      class="input-field pr-9"
      :placeholder="$t('common.student_search')"
      :aria-expanded="open"
      @focus="onFocus"
      @input="onInput"
      @keydown="onKey"
      @keydown.esc="open = false"
    >
    <InputClearButton v-if="query" @clear="query = ''; onInput()" />
    <ul
      v-if="open && (results.length || searched)"
      class="panel-float absolute z-20 mt-1 w-full max-h-60 overflow-y-auto py-1"
      role="listbox"
    >
      <li v-for="s in results" :key="s.studentId">
        <button
          type="button"
          role="option"
          :aria-selected="s.studentId === modelValue"
          class="w-full text-left px-3 py-2 text-sm hover:bg-surface-2"
          @mousedown.prevent="choose(s)"
        >
          <span class="font-semibold">{{ name(s) }}</span>
          <span class="ml-2 text-xs text-ink-subtle font-mono">{{ s.studentCode }}</span>
        </button>
      </li>
      <li v-if="searched && !results.length" class="px-3 py-2 text-sm text-ink-subtle">{{ $t('common.no_student_match') }}</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Student } from '../domain/models/Student';
import { adminRepository } from '../infrastructure/api/AdminRepository';
import { usCharForKey } from '../utils/scannerKeys';

// Type-ahead student search against the API (name or code), for forms that
// need one student — instead of asking staff to type a numeric student ID.
// With classId, only that class's students are offered, and focusing the empty box lists them.
const props = defineProps<{ modelValue: number | null; inputId?: string; initialLabel?: string; classId?: number | null }>();
const emit = defineEmits<{ (e: 'update:modelValue', id: number | null): void }>();

const { locale } = useI18n();
const name = (s: Student) => (locale.value === 'lo' ? s.fullNameLo : s.fullNameEn) || s.fullNameEn;

const query = ref(props.initialLabel ?? '');
const results = ref<Student[]>([]);
const searched = ref(false);
const open = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function search(q: string) {
  const classId = props.classId || undefined;
  const res = await adminRepository.getStudents({ search: q || undefined, classId, limit: classId ? 100 : 10, status: 'active' });
  results.value = res.students;
  searched.value = true;
}

function onFocus() {
  open.value = true;
  if (props.classId && !query.value.trim() && !searched.value) search('');
}

function onInput() {
  emit('update:modelValue', null);
  clearTimeout(timer);
  const q = query.value.trim();
  if (!q && props.classId) { search(''); return; }
  if (!q) { results.value = []; searched.value = false; return; }
  timer = setTimeout(() => search(q), 250);
}

// A USB card reader types the UID as a burst of keys ending in Enter. The burst is
// read from the physical keys (so a Lao layout still gives the real UID), replaces
// whatever was in the box, and picks the card's student straight away.
const SCAN_KEY_GAP_MS = 50;
const SCAN_MIN_LENGTH = 4;
let lastKeyAt = 0;
let burst: string[] = [];

async function onKey(event: KeyboardEvent) {
  // Shift, Caps Lock, arrows ... type nothing: they neither start nor break a burst.
  if (event.key !== 'Enter' && event.key.length !== 1) return;
  const now = performance.now();
  const fast = now - lastKeyAt < SCAN_KEY_GAP_MS;
  lastKeyAt = now;

  if (event.key !== 'Enter') {
    if (!fast) burst = [];
    // A plain ASCII key is taken as typed; anything else (a Lao letter) from its physical key.
    const ch = /^[ -~]$/.test(event.key)
      ? event.key
      : usCharForKey(event.code, event.shiftKey, event.getModifierState?.('CapsLock') ?? false);
    if (ch !== null) burst.push(ch);
    return;
  }

  const scanned = fast && burst.length >= SCAN_MIN_LENGTH ? burst.join('') : '';
  burst = [];
  if (!scanned && results.value.length !== 1) return;
  event.preventDefault(); // keep Enter from submitting the surrounding form
  if (scanned) {
    clearTimeout(timer);
    emit('update:modelValue', null);
    query.value = scanned;
    open.value = true;
    await search(scanned);
  }
  if (results.value.length === 1) choose(results.value[0]!);
}

function choose(s: Student) {
  query.value = `${name(s)} · ${s.studentCode}`;
  emit('update:modelValue', s.studentId);
  open.value = false;
}

onBeforeUnmount(() => clearTimeout(timer));
</script>
