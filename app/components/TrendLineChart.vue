<template>
  <div class="viz-root flex flex-col gap-3">
    <!-- Optional #title slot shares the row with the legend (legend on the right). -->
    <div v-if="series.length > 1 || $slots.title" class="flex items-center gap-x-4 gap-y-1 flex-wrap">
      <slot name="title" />
      <div v-if="series.length > 1" class="flex items-center gap-4 flex-wrap" :class="$slots.title ? 'ml-auto' : ''">
        <div v-for="s in series" :key="s.label" class="flex items-center gap-1.5">
          <span class="inline-block w-3 h-0.5 rounded-full shrink-0" :style="{ backgroundColor: s.color }" />
          <span class="text-xs text-ink-muted">{{ s.label }}</span>
        </div>
      </div>
    </div>

    <div class="relative select-none" :style="{ height: `${height}px` }" @mouseleave="hovered = null">
      <!-- Grid + y ticks -->
      <div class="absolute inset-0 pb-6 pointer-events-none" aria-hidden="true">
        <div class="relative h-full">
          <div
            v-for="tick in yTicks"
            :key="tick.value"
            class="absolute left-0 right-0 flex items-center gap-2"
            :style="{ bottom: `${tick.frac * 100}%`, transform: 'translateY(50%)' }"
          >
            <span class="w-9 shrink-0 text-right text-[10px] text-ink-subtle tnum">{{ tick.label }}</span>
            <span class="flex-1 h-px" :class="tick.value === 0 ? 'bg-line-strong' : 'bg-line'" />
          </div>
        </div>
      </div>

      <!-- Lines + Area SVG (non-scaling stroke so lines stay crisp at any width) -->
      <div class="absolute inset-0 pl-11 pb-6 pointer-events-none" aria-hidden="true">
        <svg
          v-if="categories.length > 0"
          class="w-full h-full overflow-visible"
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient
              v-for="(s, si) in series"
              :id="`line-grad-${uid}-${si}`"
              :key="`g-${s.label}`"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" :stop-color="s.color" stop-opacity="0.18" />
              <stop offset="100%" :stop-color="s.color" stop-opacity="0.0" />
            </linearGradient>
          </defs>

          <g v-for="(s, si) in series" :key="s.label">
            <path
              v-if="categories.length > 1"
              :d="areaPath(s)"
              :fill="`url(#line-grad-${uid}-${si})`"
              class="transition-opacity duration-300"
              :style="{ opacity: mounted ? 1 : 0 }"
            />
            <path
              v-if="categories.length > 1"
              :d="linePath(s)"
              fill="none"
              :stroke="s.color"
              stroke-width="2.25"
              stroke-linecap="round"
              stroke-linejoin="round"
              vector-effect="non-scaling-stroke"
              class="transition-opacity duration-300"
              :style="{ opacity: mounted ? 1 : 0 }"
            />
          </g>
        </svg>
      </div>

      <!-- Interactive columns, dots, end-label & tooltips -->
      <div class="absolute inset-0 pl-11 flex">
        <div
          v-for="(cat, ci) in categories"
          :key="ci"
          class="relative flex-1 flex flex-col outline-none"
          tabindex="0"
          :aria-label="columnLabel(ci)"
          @mouseenter="hovered = ci"
          @focus="hovered = ci"
          @blur="hovered = null"
        >
          <div class="relative flex-1 flex items-end justify-center">
            <!-- Vertical hover guide -->
            <div
              class="w-px h-full transition-opacity duration-150"
              :class="hovered === ci ? 'bg-line-strong opacity-100' : 'opacity-0'"
            />

            <!-- End label above last point of primary series -->
            <span
              v-if="ci === categories.length - 1 && endLabel && series.length && total(ci) > 0"
              class="absolute z-10 text-[11px] font-semibold text-ink tnum whitespace-nowrap -translate-y-2"
              :style="{ bottom: `${pointPct(series[0]!, ci)}%` }"
            >{{ endLabel }}</span>

            <!-- Circular data points -->
            <span
              v-for="s in series"
              :key="s.label"
              class="absolute z-[2] rounded-full border-2 border-surface transition-transform duration-150"
              :class="hovered === ci ? 'w-3 h-3 scale-110' : 'w-2.5 h-2.5'"
              :style="{
                bottom: `${pointPct(s, ci)}%`,
                transform: 'translateY(50%)',
                backgroundColor: s.color,
                opacity: mounted ? 1 : 0,
              }"
            />
          </div>

          <span
            class="h-6 flex items-end justify-center text-[10px] tnum transition-colors"
            :class="hovered === ci ? 'text-ink font-semibold' : 'text-ink-subtle'"
          >{{ cat }}</span>

          <!-- Tooltip -->
          <div
            v-if="hovered === ci"
            class="pointer-events-none absolute z-20 bottom-full mb-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg whitespace-nowrap"
            :class="ci < categories.length / 2 ? 'left-0' : 'right-0'"
            role="tooltip"
          >
            <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle mb-1.5">{{ titleOf(ci) }}</p>
            <div class="flex flex-col gap-1">
              <div v-for="s in series" :key="s.label" class="flex items-center justify-between gap-5">
                <span class="flex items-center gap-1.5 text-ink-muted">
                  <span class="inline-block w-2 h-2 rounded-full" :style="{ backgroundColor: s.color }" />
                  {{ s.label }}
                </span>
                <span class="font-semibold text-ink tnum">
                  {{ valuePrefix }}{{ formatValue(valueOf(s, ci)) }}<span v-if="series.length > 1 && total(ci) > 0" class="ml-1 font-normal text-ink-subtle">{{ share(valueOf(s, ci), ci) }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Table view for screen readers -->
    <table class="sr-only">
      <thead>
        <tr><th scope="col" /><th v-for="s in series" :key="s.label" scope="col">{{ s.label }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="(cat, ci) in categories" :key="ci">
          <th scope="row">{{ titleOf(ci) }}</th>
          <td v-for="s in series" :key="s.label">{{ valuePrefix }}{{ formatValue(valueOf(s, ci)) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, useId } from 'vue';

interface Series {
  label: string;
  color: string;
  data: number[];
}

const props = withDefaults(defineProps<{
  categories: string[];
  series: Series[];
  height?: number;
  valuePrefix?: string;
  tooltipTitles?: string[];
  endLabel?: string;
}>(), {
  height: 200,
  valuePrefix: '',
  tooltipTitles: undefined,
  endLabel: '',
});

const uid = useId();
const hovered = ref<number | null>(null);
const mounted = ref(false);
onMounted(() => requestAnimationFrame(() => { mounted.value = true; }));

const totals = computed(() =>
  props.categories.map((_, ci) => props.series.reduce((sum, s) => sum + (Number(s.data[ci]) || 0), 0)),
);

const maxValue = computed(() => {
  const seriesValues = props.series.flatMap((s) => s.data.map((v) => Number(v) || 0));
  const max = Math.max(1, ...seriesValues);
  const mag = 10 ** Math.floor(Math.log10(max));
  const step = [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].find((m) => m * mag >= max)!;
  return step * mag;
});

const yTicks = computed(() =>
  [0, 0.5, 1].map((frac) => {
    const value = maxValue.value * frac;
    return { frac, value, label: formatAxis(value) };
  }),
);

const valueOf = (s: Series, ci: number) => Number(s.data[ci]) || 0;
const total = (ci: number) => totals.value[ci] ?? 0;
const pointPct = (s: Series, ci: number) => (valueOf(s, ci) / maxValue.value) * 100;
const titleOf = (ci: number) => props.tooltipTitles?.[ci] ?? props.categories[ci] ?? '';

// Center of each flex-1 column in [0..1000] SVG X space
function pointCoords(s: Series) {
  const n = props.categories.length;
  return props.categories.map((_, ci) => {
    const x = ((ci + 0.5) / n) * 1000;
    const y = 100 - pointPct(s, ci);
    return { x, y };
  });
}

function linePath(s: Series): string {
  const pts = pointCoords(s);
  if (!pts.length) return '';
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
}

function areaPath(s: Series): string {
  const pts = pointCoords(s);
  if (!pts.length) return '';
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  return `${linePath(s)} L ${last.x.toFixed(2)} 100 L ${first.x.toFixed(2)} 100 Z`;
}

function share(v: number, ci: number): string {
  const t = total(ci);
  return t ? `(${Math.round((v / t) * 100)}%)` : '';
}

function formatValue(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}

function formatAxis(v: number): string {
  if (v >= 1_000_000) return `${trimZero(v / 1_000_000)}M`;
  if (v >= 1_000) return `${trimZero(v / 1_000)}k`;
  return String(Math.round(v));
}

function trimZero(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}

function columnLabel(ci: number): string {
  const parts = props.series.map((s) => `${s.label} ${props.valuePrefix}${formatValue(valueOf(s, ci))}`);
  return `${titleOf(ci)}: ${parts.join(', ')}`;
}
</script>

<style scoped>
.viz-root {
  --viz-present: #1baf7a;
  --viz-excused: #2a78d6;
  --viz-absent: #eb6834;
  --viz-money: #2a78d6;
}
:global(html.dark) .viz-root {
  --viz-present: #199e70;
  --viz-excused: #3987e5;
  --viz-absent: #d95926;
  --viz-money: #3987e5;
}
</style>
