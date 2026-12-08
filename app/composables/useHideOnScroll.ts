import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';

/**
 * Native-app top bar: slides away while the page scrolls down, comes back as soon as it
 * scrolls up (or near the top, or on a new page). Phones and tablets only (below lg).
 */
export function useHideOnScroll(threshold = 64) {
  const hidden = ref(false);
  const route = useRoute();
  let lastY = 0;
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    if (window.innerWidth >= 1024 || y < threshold) hidden.value = false;
    else if (y > lastY + 6) hidden.value = true;
    else if (y < lastY - 6) hidden.value = false;
    lastY = y;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }));
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
  watch(() => route.path, () => {
    hidden.value = false;
    lastY = 0;
  });

  return hidden;
}
