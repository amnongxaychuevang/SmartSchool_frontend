import { onBeforeUnmount } from 'vue';

/**
 * Run `fn` once the user stops typing for `ms` (default 300): for a SearchInput's @input.
 *
 *   const onSearch = useDebounced(() => list.reload());
 */
export function useDebounced(fn: () => unknown, ms = 300) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  onBeforeUnmount(() => clearTimeout(timer));
  return () => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };
}
