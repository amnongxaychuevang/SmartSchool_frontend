import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

/**
 * True on a phone or tablet: below the lg breakpoint, where the parent and teacher
 * portals run as an app (bottom tab bar). Lists there scroll and load more instead of paging.
 * Always false during SSR; set on mount.
 */
export function useAppMode() {
  const isApp = ref(false);
  let mq: MediaQueryList | null = null;
  const update = () => {
    isApp.value = !!mq?.matches;
  };
  onMounted(() => {
    mq = window.matchMedia('(max-width: 1023.98px)');
    update();
    mq.addEventListener('change', update);
  });
  onBeforeUnmount(() => mq?.removeEventListener('change', update));
  return isApp;
}

/**
 * Calls onReach when the sentinel (an element after the list) comes near the screen,
 * so the next batch is loading before the reader gets to the end.
 * Call recheck() after a batch lands: if the list is still too short to push the sentinel
 * off screen, the observer fires again.
 */
export function useLoadMore(sentinel: Ref<HTMLElement | null>, onReach: () => void) {
  let io: IntersectionObserver | null = null;
  const observer = () =>
    (io ??= new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) onReach();
    }, { rootMargin: '0px 0px 400px 0px' }));

  watch(sentinel, (el, old) => {
    if (!import.meta.client) return;
    if (old) io?.unobserve(old);
    if (el) observer().observe(el);
  });
  onBeforeUnmount(() => io?.disconnect());

  return {
    recheck() {
      const el = sentinel.value;
      if (!el || !io) return;
      io.unobserve(el);
      io.observe(el); // observing again reports the current state at once
    },
  };
}
