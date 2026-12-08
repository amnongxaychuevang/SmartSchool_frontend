import { computed, ref, watch, type Ref } from 'vue';
import { useAppMode, useLoadMore } from './useAppMode';

export interface PageResult<T> {
  items: T[];
  total: number;
}

/**
 * A server-paged list that pages on a computer and grows on a phone/tablet:
 * - web (lg and up): pages of `pageSize` (20) with a PaginationBar;
 * - app (below lg): `appBatch` (30) at a time, the next batch loading as the
 *   reader scrolls near the end (put `ref="sentinel"` on an element after the list).
 * Only the newest request counts, so a quick child or filter switch never shows stale rows.
 */
export function usePagedList<T>(
  fetchPage: (page: number, limit: number) => Promise<PageResult<T>>,
  opts: { pageSize?: number; appBatch?: number } = {},
) {
  const appBatch = opts.appBatch ?? 30;
  const isApp = useAppMode();
  const rows = ref([]) as Ref<T[]>;
  const total = ref(0);
  const page = ref(1);
  const pageSize = ref(opts.pageSize ?? 20);
  const loading = ref(false);
  const error = ref<unknown>(null);
  const sentinel = ref<HTMLElement | null>(null);
  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));
  /** Number of the first row on screen, minus one (for a # column). */
  const rowOffset = computed(() => (isApp.value ? 0 : (page.value - 1) * pageSize.value));

  let seq = 0;
  let loadedAsApp: boolean | null = null;

  async function load(p = 1, append = false) {
    const mine = ++seq;
    loading.value = true;
    loadedAsApp = isApp.value;
    try {
      const res = await fetchPage(p, isApp.value ? appBatch : pageSize.value);
      if (mine !== seq) return;
      rows.value = append ? [...rows.value, ...res.items] : res.items;
      total.value = res.total;
      page.value = p;
      error.value = null;
    } catch (err) {
      if (mine !== seq) return;
      error.value = err;
      if (!append) {
        rows.value = [];
        total.value = 0;
      }
    } finally {
      if (mine === seq) loading.value = false;
    }
  }

  const { recheck } = useLoadMore(sentinel, () => {
    if (isApp.value && !loading.value && rows.value.length < total.value) load(page.value + 1, true).then(recheck);
  });
  // Turning a tablet, or resizing past lg, switches between pages and the growing list.
  watch(isApp, (app) => {
    if (loadedAsApp !== null && app !== loadedAsApp) load(1);
  });

  return {
    isApp,
    rows,
    total,
    page,
    pageSize,
    totalPages,
    rowOffset,
    loading,
    error,
    sentinel,
    load,
    reload: () => load(1),
    setPageSize(size: number) {
      pageSize.value = size;
      return load(1);
    },
    /** For a function ref on the element after the list: ':ref="list.setSentinel"'. */
    setSentinel(el: unknown) {
      sentinel.value = el instanceof HTMLElement ? el : null;
    },
    /** Empty the list (e.g. no child picked) and drop any request still in flight. */
    clear() {
      seq++;
      rows.value = [];
      total.value = 0;
      page.value = 1;
      loading.value = false;
    },
  };
}

/** What usePagedList returns, for components that take a list (e.g. PagedListFooter). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PagedList<T = any> = ReturnType<typeof usePagedList<T>>;
